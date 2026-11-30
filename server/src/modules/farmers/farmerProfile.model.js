/**
 * FarmerProfile model – extended agricultural details for farmers.
 * Note: Sensitive IDs (Aadhaar/PAN) are intentionally not collected.
 */
import mongoose from 'mongoose';

const farmerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    farmSizeAcres: {
      type: Number,
      min: [0, 'Farm size cannot be negative'],
      default: 0,
    },
    farmingType: {
      type: String,
      enum: ['conventional', 'organic', 'natural', 'mixed'],
      default: 'conventional',
    },
    irrigationType: {
      type: String,
      enum: ['rainfed', 'canal', 'borewell', 'drip', 'sprinkler', 'mixed'],
      default: 'rainfed',
    },
    soilType: {
      type: String,
      trim: true,
      default: '',
    },
    primaryCrops: {
      type: [String],
      default: [],
    },
    fpoMember: {
      type: Boolean,
      default: false,
    },
    fpoName: {
      type: String,
      trim: true,
      default: '',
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

const FarmerProfile = mongoose.model('FarmerProfile', farmerProfileSchema);

export default FarmerProfile;
