/**
 * CropListing model – represents agricultural produce listed by farmers/FPOs.
 */
import mongoose from 'mongoose';

export const CROP_CATEGORIES = [
  'Rice',
  'Wheat',
  'Maize',
  'Tomato',
  'Onion',
  'Cotton',
  'Sugarcane',
  'Potato',
  'Pulses',
  'Fruits',
  'Vegetables',
  'Other',
];

export const LISTING_STATUSES = [
  'AVAILABLE',
  'ACTIVE_AUCTION',
  'RESERVED',
  'SOLD',
  'CANCELLED',
  'EXPIRED',
];

const cropListingSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: CROP_CATEGORIES,
      required: [true, 'Crop category is required'],
      index: true,
    },
    variety: {
      type: String,
      trim: true,
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.1, 'Quantity must be greater than 0'],
    },
    unit: {
      type: String,
      enum: ['quintal', 'kg', 'ton'],
      default: 'quintal',
    },
    expectedPrice: {
      type: Number,
      required: [true, 'Expected price per unit is required'],
      min: [1, 'Expected price must be positive'],
    },
    minimumAcceptablePrice: {
      type: Number,
      required: [true, 'Minimum acceptable price per unit is required'],
      min: [1, 'Minimum acceptable price must be positive'],
    },
    qualityGrade: {
      type: String,
      enum: ['A', 'B', 'C', 'Standard', 'Organic'],
      default: 'Standard',
    },
    declaredMoisturePercent: {
      type: Number,
      min: 0,
      max: 100,
    },
    images: {
      type: [String],
      default: [],
    },
    harvestDate: {
      type: Date,
    },
    location: {
      state: { type: String, required: [true, 'State is required'], trim: true },
      district: { type: String, required: [true, 'District is required'], trim: true },
      village: { type: String, trim: true, default: '' },
      pickupInstructions: { type: String, trim: true, default: '' },
    },
    storageConditions: {
      type: String,
      trim: true,
      default: '',
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
    status: {
      type: String,
      enum: LISTING_STATUSES,
      default: 'AVAILABLE',
      index: true,
    },
    reservedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reservedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for marketplace search and filtering
cropListingSchema.index({ status: 1, category: 1, 'location.state': 1 });
cropListingSchema.index({ cropName: 'text', variety: 'text', 'location.district': 'text' });

const CropListing = mongoose.model('CropListing', cropListingSchema);

export default CropListing;
