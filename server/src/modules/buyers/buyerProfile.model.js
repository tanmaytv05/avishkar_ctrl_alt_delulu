/**
 * BuyerProfile model – business and procurement details for buyers/traders.
 */
import mongoose from 'mongoose';

const buyerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    buyerType: {
      type: String,
      enum: ['wholesaler', 'retailer', 'processor', 'exporter', 'fpo', 'consumer'],
      default: 'wholesaler',
    },
    preferredCrops: {
      type: [String],
      default: [],
    },
    operatingStates: {
      type: [String],
      default: [],
    },
    averageMonthlyVolumeQuintals: {
      type: Number,
      min: 0,
      default: 0,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    reliabilityScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 100,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const BuyerProfile = mongoose.model('BuyerProfile', buyerProfileSchema);

export default BuyerProfile;
