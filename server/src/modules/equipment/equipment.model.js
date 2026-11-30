/**
 * EquipmentProduct & EquipmentOrder models – agricultural tools, seeds, and equipment store.
 */
import mongoose from 'mongoose';

export const EQUIPMENT_CATEGORIES = [
  'Machinery',
  'Tools',
  'Seeds',
  'Fertilizers',
  'Irrigation',
  'Sprayers',
  'Harvesting',
  'Other',
];

const equipmentProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: EQUIPMENT_CATEGORIES, required: true, index: true },
    companyName: { type: String, required: true, trim: true },
    companyUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 1 },
    farmerDiscountPercent: { type: Number, default: 0, min: 0, max: 80 },
    sponsoredOfferNote: { type: String, default: '' },
    stock: { type: Number, default: 50, min: 0 },
    isSampleCatalog: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const equipmentOrderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'EquipmentProduct', required: true },
        name: String,
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    rewardPointsUsed: { type: Number, default: 0 },
    finalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
      default: 'PLACED',
    },
  },
  { timestamps: true }
);

export const EquipmentProduct = mongoose.model('EquipmentProduct', equipmentProductSchema);
export const EquipmentOrder = mongoose.model('EquipmentOrder', equipmentOrderSchema);
