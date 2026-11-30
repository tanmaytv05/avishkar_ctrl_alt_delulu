/**
 * Logistics models – TransporterProfile and Shipment tracking.
 * Note: Never stores or displays fake live GPS positions.
 */
import mongoose from 'mongoose';

export const SHIPMENT_STATUSES = [
  'PICKUP_SCHEDULED',
  'PICKED_UP',
  'IN_TRANSIT',
  'ARRIVED',
  'DELIVERED',
  'COMPLETED',
];

const transporterProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyName: { type: String, required: true, trim: true },
    vehicleType: { type: String, required: true, trim: true },
    vehicleNumber: { type: String, default: '' },
    capacityQuintals: { type: Number, required: true, min: 1 },
    operatingStates: { type: [String], default: [] },
    ratePerQuintalEstimate: { type: Number, default: 100 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const shipmentSchema = new mongoose.Schema(
  {
    shipmentCode: { type: String, required: true, unique: true },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    transporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cropName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, default: 'quintal' },
    pickupLocation: { type: String, required: true },
    destinationLocation: { type: String, required: true },
    estimatedCost: { type: Number, default: 0 },
    estimatedDeliveryDate: { type: Date },
    status: {
      type: String,
      enum: SHIPMENT_STATUSES,
      default: 'PICKUP_SCHEDULED',
    },
    timeline: [
      {
        status: String,
        note: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const TransporterProfile = mongoose.model('TransporterProfile', transporterProfileSchema);
export const Shipment = mongoose.model('Shipment', shipmentSchema);
