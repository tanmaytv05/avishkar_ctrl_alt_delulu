/**
 * Dispute model – tracks quantity, quality, delivery, and payment disputes.
 */
import mongoose from 'mongoose';

const disputeSchema = new mongoose.Schema(
  {
    disputeCode: { type: String, required: true, unique: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    category: {
      type: String,
      enum: [
        'QUANTITY_MISMATCH',
        'QUALITY_MISMATCH',
        'DELAYED_DELIVERY',
        'NON_PAYMENT',
        'PAYMENT_STATUS',
        'OTHER',
      ],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    evidenceNotes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'],
      default: 'OPEN',
    },
    resolutionNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    auditHistory: [
      {
        action: String,
        actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Dispute = mongoose.model('Dispute', disputeSchema);

export default Dispute;
