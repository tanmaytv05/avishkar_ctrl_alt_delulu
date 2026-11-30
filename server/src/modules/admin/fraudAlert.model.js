/**
 * FraudAlert model – rule-based suspicious activity flags requiring human admin review.
 * Never automatically bans or penalizes users without human review.
 */
import mongoose from 'mongoose';

const fraudAlertSchema = new mongoose.Schema(
  {
    alertCode: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    indicatorType: {
      type: String,
      enum: [
        'REPEATED_CANCELLATIONS',
        'UNUSUAL_BID_SPIKE',
        'FAILED_PAYMENTS',
        'DUPLICATE_RESERVATION_ATTEMPT',
      ],
      required: true,
    },
    severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
    details: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING_REVIEW', 'CLEARED', 'ACTION_TAKEN'],
      default: 'PENDING_REVIEW',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

const FraudAlert = mongoose.model('FraudAlert', fraudAlertSchema);

export default FraudAlert;
