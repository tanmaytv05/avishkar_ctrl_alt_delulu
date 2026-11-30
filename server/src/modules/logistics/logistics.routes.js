/**
 * Logistics & Transportation routes – transporter registration, quotations, and shipment tracking.
 */
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, authorize } from '../../middleware/auth.js';
import { TransporterProfile, Shipment, SHIPMENT_STATUSES } from './logistics.model.js';
import Transaction from '../transactions/transaction.model.js';

const router = Router();

/** GET /api/logistics/transporters */
router.get('/transporters', authenticate, async (_req, res, next) => {
  try {
    const transporters = await TransporterProfile.find({ isAvailable: true })
      .populate('user', 'name mobile state district isVerified')
      .sort({ capacityQuintals: -1 });
    res.json({ success: true, data: { transporters } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/logistics/transporters – Register/update transporter vehicle */
router.post('/transporters', authenticate, authorize('transporter', 'admin'), async (req, res, next) => {
  try {
    const { companyName, vehicleType, vehicleNumber, capacityQuintals, operatingStates, ratePerQuintalEstimate } = req.body;
    const profile = await TransporterProfile.findOneAndUpdate(
      { user: req.user.id },
      {
        $set: {
          companyName: companyName || req.user.name,
          vehicleType: vehicleType || '10-Ton Agricultural Truck',
          vehicleNumber: vehicleNumber || '',
          capacityQuintals: Number(capacityQuintals) || 100,
          operatingStates: operatingStates || ['Karnataka', 'Rajasthan'],
          ratePerQuintalEstimate: Number(ratePerQuintalEstimate) || 100,
          isAvailable: true,
        },
      },
      { upsert: true, new: true }
    );
    res.status(201).json({ success: true, data: { transporter: profile } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/logistics/shipments – Schedule shipment for a transaction */
router.post('/shipments', authenticate, async (req, res, next) => {
  try {
    const { transactionId, pickupLocation, destinationLocation, estimatedCost, transporterId, estimatedDeliveryDate } = req.body;

    let txn = null;
    if (transactionId) {
      txn = await Transaction.findById(transactionId);
      if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const shipment = await Shipment.create({
      shipmentCode: `SHP-${uuidv4().slice(0, 8).toUpperCase()}`,
      transaction: txn?._id || null,
      farmer: txn?.farmer || req.user.id,
      buyer: txn?.buyer || req.user.id,
      transporter: transporterId || null,
      cropName: txn?.cropName || req.body.cropName || 'Maize',
      quantity: txn?.quantity || Number(req.body.quantity) || 100,
      unit: txn?.unit || 'quintal',
      pickupLocation: pickupLocation || 'Shivamogga, Karnataka',
      destinationLocation: destinationLocation || 'Jaipur, Rajasthan',
      estimatedCost: Number(estimatedCost) || 8000,
      estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : new Date(Date.now() + 3 * 86400000),
      status: 'PICKUP_SCHEDULED',
      timeline: [{ status: 'PICKUP_SCHEDULED', note: 'Shipment scheduled on AgriConnect AI' }],
    });

    res.status(201).json({ success: true, message: 'Shipment scheduled', data: { shipment } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/logistics/shipments/my */
router.get('/shipments/my', authenticate, async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : {
            $or: [{ farmer: req.user.id }, { buyer: req.user.id }, { transporter: req.user.id }],
          };

    const shipments = await Shipment.find(filter)
      .populate('farmer', 'name state district')
      .populate('buyer', 'name state district')
      .populate('transporter', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { shipments } });
  } catch (error) {
    next(error);
  }
});

/** PATCH /api/logistics/shipments/:id/status – Advance shipment milestone */
router.patch('/shipments/:id/status', authenticate, async (req, res, next) => {
  try {
    const { status, note } = req.body;
    if (!SHIPMENT_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid shipment status' });
    }

    const shipment = await Shipment.findByIdAndUpdate(
      req.params.id,
      {
        $set: { status },
        $push: { timeline: { status, note: note || `Updated to ${status}` } },
      },
      { new: true }
    );

    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });

    res.json({ success: true, message: `Shipment status updated to ${status}`, data: { shipment } });
  } catch (error) {
    next(error);
  }
});

export default router;
