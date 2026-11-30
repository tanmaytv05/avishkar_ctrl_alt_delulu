/**
 * QualityReport model – digital lot tracking & independent quality verification.
 * Note: Farmer-declared quality and verifier-measured quality are stored separately.
 */
import mongoose from 'mongoose';

const qualityReportSchema = new mongoose.Schema(
  {
    lotCode: { type: String, required: true, unique: true, index: true },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropListing',
      required: true,
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cropName: { type: String, required: true },
    declaredQuality: { type: String, default: 'Standard' },
    declaredMoisturePercent: { type: Number, default: null },
    verifiedQuality: { type: String, default: '' },
    measuredMoisturePercent: { type: Number, default: null },
    verifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'RETEST_REQUESTED', 'DISPUTED'],
      default: 'PENDING',
    },
    verificationDate: { type: Date, default: null },
    notes: { type: String, default: '' },
    evidenceUrls: { type: [String], default: [] },
    qrVerificationPath: { type: String, required: true },
  },
  { timestamps: true }
);

const QualityReport = mongoose.model('QualityReport', qualityReportSchema);

export default QualityReport;
