/**
 * Transaction model – created when a farmer accepts a winning bid.
 */
import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    transactionCode: {
      type: String,
      required: true,
      unique: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CropListing',
      required: true,
    },
    auction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Auction',
      required: true,
    },
    bid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bid',
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cropName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    agreedPricePerUnit: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    deliveryTerms: { type: String, default: 'Ex-Farm Pickup' },
    status: {
      type: String,
      enum: ['PENDING_PAYMENT', 'PAID', 'IN_DELIVERY', 'COMPLETED', 'DISPUTED', 'CANCELLED'],
      default: 'PENDING_PAYMENT',
      index: true,
    },
    acceptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
