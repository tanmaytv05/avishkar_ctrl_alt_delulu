/**
 * Equipment Marketplace routes – catalog browsing, sponsored offers, and orders with reward redemption.
 */
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, authorize } from '../../middleware/auth.js';
import { EquipmentProduct, EquipmentOrder } from './equipment.model.js';
import { RewardAccount, RewardTransaction } from '../rewards/reward.model.js';

const router = Router();

const SAMPLE_EQUIPMENT = [
  {
    name: 'Battery Knapsack Sprayer (16L)',
    category: 'Sprayers',
    companyName: 'AgriTech Demo Catalog',
    description: '12V rechargeable agricultural sprayer with brass nozzle.',
    price: 3200,
    farmerDiscountPercent: 10,
    sponsoredOfferNote: 'Demo Catalog Offer: 10% Farmer Discount',
    isSampleCatalog: true,
  },
  {
    name: 'Hybrid Yellow Maize Seeds (5 kg Pack)',
    category: 'Seeds',
    companyName: 'Bharat Seeds Demo Catalog',
    description: 'High-yield drought-tolerant hybrid maize seeds.',
    price: 1450,
    farmerDiscountPercent: 15,
    sponsoredOfferNote: 'Demo Catalog Offer: 15% Seasonal Discount',
    isSampleCatalog: true,
  },
  {
    name: 'Drip Irrigation Kit (1 Acre)',
    category: 'Irrigation',
    companyName: 'JalShakti Demo Catalog',
    description: 'Complete lateral pipes, drippers, and filter unit for 1 acre.',
    price: 14500,
    farmerDiscountPercent: 12,
    sponsoredOfferNote: 'Demo Catalog Offer: 12% Water-Saving Discount',
    isSampleCatalog: true,
  },
  {
    name: 'Handheld Maize Sheller & Sickle Kit',
    category: 'Tools',
    companyName: 'Kisan Tools Demo Catalog',
    description: 'Ergonomic steel hand tools for harvesting and shelling.',
    price: 850,
    farmerDiscountPercent: 5,
    sponsoredOfferNote: '',
    isSampleCatalog: true,
  },
];

const ensureSampleEquipment = async () => {
  const count = await EquipmentProduct.countDocuments();
  if (count === 0) {
    await EquipmentProduct.insertMany(SAMPLE_EQUIPMENT);
  }
};

/** GET /api/equipment – List & filter equipment products */
router.get('/', async (req, res, next) => {
  try {
    await ensureSampleEquipment();
    const { category, q } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (q) filter.name = new RegExp(q.trim(), 'i');

    const products = await EquipmentProduct.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: { products } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/equipment – Company or Admin creates a product listing */
router.post('/', authenticate, authorize('company', 'admin'), async (req, res, next) => {
  try {
    const product = await EquipmentProduct.create({
      ...req.body,
      companyUser: req.user.id,
      isSampleCatalog: false,
    });
    res.status(201).json({ success: true, data: { product } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/equipment/orders – Place equipment order (supports reward point redemption) */
router.post('/orders', authenticate, async (req, res, next) => {
  try {
    const { items, rewardPointsToUse = 0 } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Order items are required' });
    }

    let subtotal = 0;
    let discountAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await EquipmentProduct.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });
      }
      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const itemSubtotal = product.price * qty;
      const itemDiscount = Math.round((itemSubtotal * (product.farmerDiscountPercent || 0)) / 100);
      subtotal += itemSubtotal;
      discountAmount += itemDiscount;

      orderItems.push({
        product: product._id,
        name: product.name,
        quantity: qty,
        unitPrice: product.price,
      });
    }

    let rewardPointsUsed = 0;
    const requestedPoints = Math.max(0, parseInt(rewardPointsToUse, 10) || 0);
    if (requestedPoints > 0) {
      const maxRedeemable = Math.max(0, subtotal - discountAmount);
      const actualPoints = Math.min(requestedPoints, maxRedeemable);
      if (actualPoints > 0) {
        const updatedAcc = await RewardAccount.findOneAndUpdate(
          { user: req.user.id, totalPoints: { $gte: actualPoints } },
          { $inc: { totalPoints: -actualPoints, redeemedPoints: actualPoints } },
          { new: true }
        );
        if (!updatedAcc) {
          return res.status(400).json({ success: false, message: 'Insufficient reward points' });
        }
        rewardPointsUsed = actualPoints;
        await RewardTransaction.create({
          user: req.user.id,
          type: 'REDEEM',
          points: actualPoints,
          reason: 'Redeemed on agricultural equipment order',
        });
      }
    }

    const finalAmount = Math.max(0, subtotal - discountAmount - rewardPointsUsed);

    const order = await EquipmentOrder.create({
      orderCode: `EQP-${uuidv4().slice(0, 8).toUpperCase()}`,
      buyer: req.user.id,
      items: orderItems,
      subtotal,
      discountAmount,
      rewardPointsUsed,
      finalAmount,
    });

    res.status(201).json({
      success: true,
      message: 'Equipment order placed successfully',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
});

/** GET /api/equipment/orders/my – User's equipment order history */
router.get('/orders/my', authenticate, async (req, res, next) => {
  try {
    const orders = await EquipmentOrder.find({ buyer: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: { orders } });
  } catch (error) {
    next(error);
  }
});

export default router;
