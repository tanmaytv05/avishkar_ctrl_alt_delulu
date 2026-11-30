/**
 * Bid model – individual competitive bids placed in an Auction.
 */
import mongoose from 'mongoose';

const bidSchema = new mongoose.Schema(
  {
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: true,
      index: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropListing',
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountPerUnit: {
      type: Number,
      required: [true, 'Bid amount per unit is required'],
      min: [1, 'Bid amount must be positive'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    deliveryTerms: {
      type: String,
      trim: true,
      default: 'Ex-Farm Pickup',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'OUTBID', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'],
      default: 'ACTIVE',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

bidSchema.index({ auction: 1, amountPerUnit: -1, createdAt: -1 });

const Bid = mongoose.model('Bid', bidSchema);

export default Bid;
