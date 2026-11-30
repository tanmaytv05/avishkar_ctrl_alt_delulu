/**
 * Admin routes – platform metrics, user moderation, disputes, and human-reviewed fraud alerts.
 */
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, authorize } from '../../middleware/auth.js';
import User from '../users/user.model.js';
import CropListing from '../listings/listing.model.js';
import Auction from '../auctions/auction.model.js';
import Bid from '../bids/bid.model.js';
import Transaction from '../transactions/transaction.model.js';
import { RewardTransaction } from '../rewards/reward.model.js';
import { EquipmentProduct } from '../equipment/equipment.model.js';
import { WalletTransaction } from '../wallet/wallet.model.js';
import QualityReport from '../quality/quality.model.js';
import Dispute from './dispute.model.js';
import FraudAlert from './fraudAlert.model.js';

const router = Router();

// All admin endpoints require role === 'admin'
router.use(authenticate, authorize('admin'));

/** GET /api/admin/dashboard – Platform-wide metrics */
router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalFarmers,
      totalBuyers,
      activeListings,
      activeAuctions,
      totalBids,
      completedTransactions,
      rewardEarnAgg,
      equipmentProducts,
      walletTransactions,
      pendingVerifications,
      openDisputes,
      pendingFraudAlerts,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'buyer' }),
      CropListing.countDocuments({ status: { $in: ['AVAILABLE', 'ACTIVE_AUCTION'] } }),
      Auction.countDocuments({ status: 'ACTIVE' }),
      Bid.countDocuments(),
      Transaction.countDocuments(),
      RewardTransaction.aggregate([
        { $match: { type: 'EARN' } },
        { $group: { _id: null, total: { $sum: '$points' } } },
      ]),
      EquipmentProduct.countDocuments(),
      WalletTransaction.countDocuments(),
      QualityReport.countDocuments({ verificationStatus: 'PENDING' }),
      Dispute.countDocuments({ status: { $in: ['OPEN', 'UNDER_REVIEW'] } }),
      FraudAlert.countDocuments({ status: 'PENDING_REVIEW' }),
    ]);

    res.json({
      success: true,
      data: {
        metrics: {
          totalUsers,
          totalFarmers,
          totalBuyers,
          activeListings,
          activeAuctions,
          totalBids,
          completedTransactions,
          totalRewardsIssued: rewardEarnAgg[0]?.total || 0,
          equipmentProducts,
          walletTransactions,
          pendingVerifications,
          openDisputes,
          pendingFraudAlerts,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

/** GET /api/admin/users */
router.get('/users', async (req, res, next) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: { users } });
  } catch (error) {
    next(error);
  }
});

/** PATCH /api/admin/users/:id/status – Verify or activate/deactivate user */
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const { isVerified, isActive } = req.body;
    const update = {};
    if (isVerified !== undefined) update.isVerified = Boolean(isVerified);
    if (isActive !== undefined) update.isActive = Boolean(isActive);

    const user = await User.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, message: 'User status updated', data: { user } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/admin/transactions */
router.get('/transactions', async (_req, res, next) => {
  try {
    const transactions = await Transaction.find()
      .populate('farmer', 'name state')
      .populate('buyer', 'name state')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: { transactions } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/admin/disputes */
router.get('/disputes', async (_req, res, next) => {
  try {
    const disputes = await Dispute.find()
      .populate('raisedBy', 'name role mobile state')
      .populate('transaction', 'transactionCode cropName totalAmount')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { disputes } });
  } catch (error) {
    next(error);
  }
});

/** PATCH /api/admin/disputes/:id – Review & resolve a dispute */
router.patch('/disputes/:id', async (req, res, next) => {
  try {
    const { status, resolutionNote } = req.body;
    const dispute = await Dispute.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: status || 'RESOLVED',
          resolutionNote: resolutionNote || 'Reviewed by administrator',
          reviewedBy: req.user.id,
        },
        $push: {
          auditHistory: {
            action: `STATUS_${status || 'RESOLVED'}`,
            actor: req.user.id,
            note: resolutionNote || '',
          },
        },
      },
      { new: true }
    );
    if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found' });
    res.json({ success: true, message: 'Dispute updated', data: { dispute } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/admin/fraud-alerts */
router.get('/fraud-alerts', async (_req, res, next) => {
  try {
    const alerts = await FraudAlert.find()
      .populate('user', 'name role mobile state')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { alerts } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/admin/fraud-alerts/scan – Deterministic rule-based check (human review required) */
router.post('/fraud-alerts/scan', async (_req, res, next) => {
  try {
    const createdAlerts = [];

    // Rule 1: Check for listings with >= 3 cancellations by the same farmer
    const cancelledAgg = await CropListing.aggregate([
      { $match: { status: 'CANCELLED' } },
      { $group: { _id: '$farmer', count: { $sum: 1 } } },
      { $match: { count: { $gte: 3 } } },
    ]);

    for (const item of cancelledAgg) {
      const existing = await FraudAlert.findOne({
        user: item._id,
        indicatorType: 'REPEATED_CANCELLATIONS',
        status: 'PENDING_REVIEW',
      });
      if (!existing) {
        const alert = await FraudAlert.create({
          alertCode: `ALT-${uuidv4().slice(0, 8).toUpperCase()}`,
          user: item._id,
          indicatorType: 'REPEATED_CANCELLATIONS',
          severity: 'MEDIUM',
          details: `User has ${item.count} cancelled listings. Flagged for human admin review.`,
        });
        createdAlerts.push(alert);
      }
    }

    res.json({
      success: true,
      message: `Rule scan complete. ${createdAlerts.length} new alert(s) queued for human review.`,
      data: { createdAlerts },
    });
  } catch (error) {
    next(error);
  }
});

/** PATCH /api/admin/fraud-alerts/:id – Human review decision */
router.patch('/fraud-alerts/:id', async (req, res, next) => {
  try {
    const { status, reviewNotes } = req.body;
    const alert = await FraudAlert.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: status || 'CLEARED',
          reviewNotes: reviewNotes || '',
          reviewedBy: req.user.id,
        },
      },
      { new: true }
    );
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' });
    res.json({ success: true, message: 'Fraud alert reviewed', data: { alert } });
  } catch (error) {
    next(error);
  }
});

export default router;
