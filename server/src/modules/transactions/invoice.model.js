/**
 * Invoice model – automatically generated when a farmer accepts a bid.
 */
import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: true,
      unique: true,
    },
    shipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shipment',
      default: null,
    },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    cropName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    agreedPricePerUnit: { type: Number, required: true },
    subtotalAmount: { type: Number, required: true },
    estimatedTransportCost: { type: Number, default: 0 },
    farmerPlatformFee: { type: Number, default: 0 }, // Always 0 – free for farmers
    totalPayableAmount: { type: Number, required: true },
    deliveryTerms: { type: String, default: 'Ex-Farm Pickup' },
    pickupLocation: { type: String, default: '' },
    destinationLocation: { type: String, default: '' },
    status: {
      type: String,
      enum: ['ISSUED', 'PAID', 'CANCELLED'],
      default: 'ISSUED',
    },
    issuedAt: { type: Date, default: Date.now },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Invoice = mongoose.model('Invoice', invoiceSchema);

export default Invoice;
