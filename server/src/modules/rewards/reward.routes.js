/**
 * Rewards routes & controller – idempotent point earning, atomic redemption, and ledger.
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { RewardAccount, RewardTransaction } from './reward.model.js';

const router = Router();

/** Helper to award points idempotently */
export const awardPointsIdempotent = async ({ userId, points, reason, referenceKey }) => {
  if (referenceKey) {
    const existing = await RewardTransaction.findOne({ referenceKey });
    if (existing) return { awarded: false, transaction: existing };
  }

  await RewardAccount.findOneAndUpdate(
    { user: userId },
    {
      $inc: { totalPoints: points, earnedPoints: points },
    },
    { upsert: true, new: true }
  );

  const txn = await RewardTransaction.create({
    user: userId,
    type: 'EARN',
    points,
    reason,
    referenceKey: referenceKey || undefined,
  });

  return { awarded: true, transaction: txn };
};

/** GET /api/rewards – Get user's reward balance & history */
router.get('/', authenticate, async (req, res, next) => {
  try {
    // Grant idempotent welcome bonus on first visit
    await awardPointsIdempotent({
      userId: req.user.id,
      points: 50,
      reason: 'Welcome registration loyalty bonus',
      referenceKey: `welcome-${req.user.id}`,
    });

    const [account, history] = await Promise.all([
      RewardAccount.findOne({ user: req.user.id }),
      RewardTransaction.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30),
    ]);

    res.json({
      success: true,
      data: {
        account,
        history,
        note: 'Reward points are platform loyalty credits for eligible equipment discounts, not cash or loans.',
      },
    });
  } catch (error) {
    next(error);
  }
});

/** POST /api/rewards/redeem – Atomically redeem points for equipment discount */
router.post('/redeem', authenticate, async (req, res, next) => {
  try {
    const pointsToRedeem = parseInt(req.body.points, 10);
    const reason = req.body.reason || 'Redeemed for agricultural equipment discount';

    if (!pointsToRedeem || pointsToRedeem <= 0) {
      return res.status(400).json({ success: false, message: 'Points must be positive' });
    }

    const updated = await RewardAccount.findOneAndUpdate(
      { user: req.user.id, totalPoints: { $gte: pointsToRedeem } },
      { $inc: { totalPoints: -pointsToRedeem, redeemedPoints: pointsToRedeem } },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({ success: false, message: 'Insufficient reward points' });
    }

    const txn = await RewardTransaction.create({
      user: req.user.id,
      type: 'REDEEM',
      points: pointsToRedeem,
      reason,
    });

    res.json({
      success: true,
      message: `Redeemed ${pointsToRedeem} points (₹${pointsToRedeem} discount credit)`,
      data: { account: updated, transaction: txn },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
