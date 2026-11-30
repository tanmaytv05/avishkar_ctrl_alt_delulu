/**
 * Wallet routes – Buyer prepaid wallet (Sandbox Mode), idempotent fund addition,
 * Razorpay signature verification boundary, and crop transaction settlement.
 */
import { Router } from 'express';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, authorize } from '../../middleware/auth.js';
import config from '../../config/env.js';
import { Wallet, WalletTransaction } from './wallet.model.js';
import Transaction from '../transactions/transaction.model.js';
import Invoice from '../transactions/invoice.model.js';
import { awardPointsIdempotent } from '../rewards/reward.routes.js';

const router = Router();

/** Ensure a buyer wallet exists */
const getOrCreateWallet = async (userId) => {
  let wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    wallet = await Wallet.create({ user: userId, balance: 0, isSandbox: true });
  }
  return wallet;
};

/** GET /api/wallet – Buyer wallet balance & recent ledger */
router.get('/', authenticate, authorize('buyer', 'fpo', 'company', 'admin'), async (req, res, next) => {
  try {
    const wallet = await getOrCreateWallet(req.user.id);
    const transactions = await WalletTransaction.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({
      success: true,
      data: {
        wallet,
        transactions,
        lowBalanceWarning: wallet.balance < 1000,
        sandboxNotice:
          'Sandbox / Test Mode: Funds added here are simulated for demonstration only, not real-money stored value.',
      },
    });
  } catch (error) {
    next(error);
  }
});

/** POST /api/wallet/add-funds – Add sandbox funds idempotently */
router.post('/add-funds', authenticate, authorize('buyer', 'fpo', 'company'), async (req, res, next) => {
  try {
    const {
      amount,
      idempotencyKey,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body;

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0 || numAmount > 10000000) {
      return res.status(400).json({ success: false, message: 'Enter a valid amount (1 to 1,00,00,000)' });
    }

    // Idempotency guard against duplicate requests
    if (idempotencyKey) {
      const existing = await WalletTransaction.findOne({ idempotencyKey });
      if (existing) {
        const wallet = await Wallet.findOne({ user: req.user.id });
        return res.status(200).json({
          success: true,
          message: 'Duplicate fund request ignored (idempotent)',
          data: { wallet, transaction: existing },
        });
      }
    }

    // Verify Razorpay signature if live/test secret & signature are provided
    if (config.RAZORPAY_KEY_SECRET && razorpayOrderId && razorpayPaymentId && razorpaySignature) {
      const expectedSig = crypto
        .createHmac('sha256', config.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');
      if (expectedSig !== razorpaySignature) {
        return res.status(400).json({ success: false, message: 'Invalid payment gateway signature' });
      }
    }

    const wallet = await getOrCreateWallet(req.user.id);
    const updatedWallet = await Wallet.findOneAndUpdate(
      { _id: wallet._id },
      { $inc: { balance: numAmount } },
      { new: true }
    );

    const txn = await WalletTransaction.create({
      wallet: wallet._id,
      user: req.user.id,
      type: 'CREDIT',
      amount: numAmount,
      status: 'SUCCESS',
      paymentMode: config.RAZORPAY_KEY_SECRET && razorpaySignature ? 'RAZORPAY_TEST_VERIFIED' : 'RAZORPAY_SANDBOX_DEMO',
      paymentId: razorpayPaymentId || `SBX-${uuidv4().slice(0, 10).toUpperCase()}`,
      idempotencyKey: idempotencyKey || undefined,
      description: 'Added funds to buyer prepaid wallet (Sandbox Mode)',
    });

    res.status(201).json({
      success: true,
      message: `₹${numAmount.toLocaleString('en-IN')} added in Sandbox Mode`,
      data: { wallet: updatedWallet, transaction: txn },
    });
  } catch (error) {
    next(error);
  }
});

/** POST /api/wallet/pay-transaction – Pay for an accepted crop Transaction from wallet */
router.post('/pay-transaction', authenticate, authorize('buyer', 'fpo', 'company'), async (req, res, next) => {
  try {
    const { transactionId } = req.body;
    const cropTxn = await Transaction.findOne({
      _id: transactionId,
      buyer: req.user.id,
      status: 'PENDING_PAYMENT',
    });

    if (!cropTxn) {
      return res.status(404).json({
        success: false,
        message: 'Pending transaction not found for your account',
      });
    }

    const wallet = await getOrCreateWallet(req.user.id);
    const debitedWallet = await Wallet.findOneAndUpdate(
      { _id: wallet._id, balance: { $gte: cropTxn.totalAmount } },
      { $inc: { balance: -cropTxn.totalAmount } },
      { new: true }
    );

    if (!debitedWallet) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. Need ₹${cropTxn.totalAmount.toLocaleString('en-IN')}.`,
      });
    }

    cropTxn.status = 'PAID';
    await cropTxn.save();

    // Also mark auto-generated Invoice as PAID
    await Invoice.findOneAndUpdate(
      { transaction: cropTxn._id },
      { $set: { status: 'PAID', paidAt: new Date() } }
    );

    const walletTxn = await WalletTransaction.create({
      wallet: wallet._id,
      user: req.user.id,
      type: 'DEBIT',
      amount: cropTxn.totalAmount,
      status: 'SUCCESS',
      paymentMode: 'WALLET_SANDBOX_SETTLEMENT',
      paymentId: `PAY-${uuidv4().slice(0, 10).toUpperCase()}`,
      idempotencyKey: `pay-txn-${cropTxn._id}`,
      description: `Payment for ${cropTxn.cropName} (${cropTxn.transactionCode})`,
      relatedTransaction: cropTxn._id,
    });

    // Award loyalty points to the farmer idempotently!
    await awardPointsIdempotent({
      userId: cropTxn.farmer,
      points: 100,
      reason: `Completed sale ${cropTxn.transactionCode} (${cropTxn.cropName})`,
      referenceKey: `sale-reward-${cropTxn._id}`,
    });

    res.json({
      success: true,
      message: 'Sandbox payment completed! Farmer loyalty points awarded.',
      data: {
        wallet: debitedWallet,
        walletTransaction: walletTxn,
        transaction: cropTxn,
      },
    });
  } catch (error) {
    next(error);
  }
});

/** GET /api/wallet/transactions */
router.get('/transactions', authenticate, authorize('buyer', 'fpo', 'company', 'admin'), async (req, res, next) => {
  try {
    const transactions = await WalletTransaction.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: { transactions } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/wallet/refund – Idempotent refund to buyer wallet for a cancelled/disputed PAID transaction */
router.post('/refund', authenticate, authorize('buyer', 'fpo', 'company', 'admin'), async (req, res, next) => {
  try {
    const { transactionId, reason } = req.body;
    const cropTxn = await Transaction.findById(transactionId);
    if (!cropTxn) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (cropTxn.status !== 'PAID') {
      return res.status(400).json({
        success: false,
        message: `Only PAID transactions can be refunded (current status: ${cropTxn.status})`,
      });
    }

    const isAllowed = req.user.role === 'admin' || cropTxn.buyer.toString() === req.user.id;
    if (!isAllowed) {
      return res.status(403).json({ success: false, message: 'Not authorized to refund this transaction' });
    }

    const refundKey = `refund-txn-${cropTxn._id}`;
    const existingRefund = await WalletTransaction.findOne({ idempotencyKey: refundKey });
    if (existingRefund) {
      const wallet = await Wallet.findOne({ user: cropTxn.buyer });
      return res.json({
        success: true,
        message: 'Refund already processed (idempotent)',
        data: { wallet, walletTransaction: existingRefund },
      });
    }

    const wallet = await getOrCreateWallet(cropTxn.buyer);
    const updatedWallet = await Wallet.findOneAndUpdate(
      { _id: wallet._id },
      { $inc: { balance: cropTxn.totalAmount } },
      { new: true }
    );

    cropTxn.status = 'CANCELLED';
    await cropTxn.save();

    await Invoice.findOneAndUpdate(
      { transaction: cropTxn._id },
      { $set: { status: 'CANCELLED' } }
    );

    const walletTxn = await WalletTransaction.create({
      wallet: wallet._id,
      user: cropTxn.buyer,
      type: 'REFUND',
      amount: cropTxn.totalAmount,
      status: 'SUCCESS',
      paymentMode: 'WALLET_SANDBOX_REFUND',
      paymentId: `RFD-${uuidv4().slice(0, 10).toUpperCase()}`,
      idempotencyKey: refundKey,
      description: reason || `Refund for cancelled transaction ${cropTxn.transactionCode}`,
      relatedTransaction: cropTxn._id,
    });

    res.json({
      success: true,
      message: `₹${cropTxn.totalAmount.toLocaleString('en-IN')} refunded to buyer wallet (Sandbox Mode)`,
      data: {
        wallet: updatedWallet,
        walletTransaction: walletTxn,
        transaction: cropTxn,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
