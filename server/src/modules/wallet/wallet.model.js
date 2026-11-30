/**
 * Wallet & WalletTransaction models – Buyer-only prepaid wallet (Sandbox / Test Mode).
 * Farmer registration and marketplace access remain completely free.
 */
import mongoose from 'mongoose';

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    balance: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    isSandbox: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const walletTransactionSchema = new mongoose.Schema(
  {
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wallet',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['CREDIT', 'DEBIT', 'REFUND'],
      required: true,
    },
    amount: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED'],
      default: 'SUCCESS',
    },
    paymentMode: {
      type: String,
      default: 'RAZORPAY_SANDBOX_DEMO',
    },
    paymentId: { type: String, required: true, unique: true },
    idempotencyKey: {
      type: String,
      sparse: true,
      unique: true,
    },
    description: { type: String, default: '' },
    relatedTransaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },
  },
  { timestamps: true }
);

export const Wallet = mongoose.model('Wallet', walletSchema);
export const WalletTransaction = mongoose.model('WalletTransaction', walletTransactionSchema);
