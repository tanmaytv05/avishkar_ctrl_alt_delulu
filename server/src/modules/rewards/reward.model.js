/**
 * RewardAccount & RewardTransaction models – auditable loyalty points ledger.
 * Note: Reward points are platform loyalty credits, not loans or cash credit.
 */
import mongoose from 'mongoose';

const rewardAccountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    totalPoints: { type: Number, default: 0, min: 0 },
    earnedPoints: { type: Number, default: 0, min: 0 },
    redeemedPoints: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

const rewardTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['EARN', 'REDEEM'],
      required: true,
    },
    points: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true },
    referenceKey: {
      type: String,
      sparse: true,
      unique: true, // Prevents duplicate rewards for repeated API calls
    },
  },
  { timestamps: true }
);

export const RewardAccount = mongoose.model('RewardAccount', rewardAccountSchema);
export const RewardTransaction = mongoose.model('RewardTransaction', rewardTransactionSchema);
