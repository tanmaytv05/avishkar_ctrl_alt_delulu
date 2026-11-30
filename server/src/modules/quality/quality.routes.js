/**
 * Quality Verification & Lot Tracking routes.
 */
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, authorize } from '../../middleware/auth.js';
import QualityReport from './quality.model.js';
import CropListing from '../listings/listing.model.js';

const router = Router();

/** POST /api/quality/lots – Create a digital lot & verification request for a listing */
router.post('/lots', authenticate, authorize('farmer', 'fpo', 'admin'), async (req, res, next) => {
  try {
    const { listingId } = req.body;
    const listing = await CropListing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    const existing = await QualityReport.findOne({ listing: listing._id });
    if (existing) {
      return res.json({ success: true, message: 'Lot already exists', data: { report: existing } });
    }

    const lotCode = `LOT-${uuidv4().slice(0, 8).toUpperCase()}`;
    const report = await QualityReport.create({
      lotCode,
      listing: listing._id,
      farmer: listing.farmer,
      cropName: listing.cropName,
      declaredQuality: listing.qualityGrade,
      declaredMoisturePercent: listing.declaredMoisturePercent ?? null,
      qrVerificationPath: `/api/quality/lots/${lotCode}`,
    });

    res.status(201).json({
      success: true,
      message: 'Digital Lot ID generated for quality verification',
      data: { report },
    });
  } catch (error) {
    next(error);
  }
});

/** GET /api/quality/my – Get quality reports for farmer or verifier */
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'verifier' || req.user.role === 'admin'
        ? {}
        : { farmer: req.user.id };

    const reports = await QualityReport.find(filter)
      .populate('listing', 'cropName quantity unit location')
      .populate('farmer', 'name state district')
      .populate('verifier', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { reports } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/quality/lots/:lotCode – Server-side QR report lookup */
router.get('/lots/:lotCode', async (req, res, next) => {
  try {
    const report = await QualityReport.findOne({ lotCode: req.params.lotCode.toUpperCase() })
      .populate('listing', 'cropName variety quantity unit location status')
      .populate('farmer', 'name state district isVerified')
      .populate('verifier', 'name state');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Lot report not found' });
    }

    res.json({ success: true, data: { report } });
  } catch (error) {
    next(error);
  }
});

/** PATCH /api/quality/lots/:lotCode/verify – Verifier/Admin submits lab/field measurements */
router.patch(
  '/lots/:lotCode/verify',
  authenticate,
  authorize('verifier', 'admin'),
  async (req, res, next) => {
    try {
      const { verifiedQuality, measuredMoisturePercent, notes } = req.body;
      const report = await QualityReport.findOneAndUpdate(
        { lotCode: req.params.lotCode.toUpperCase() },
        {
          $set: {
            verifiedQuality: verifiedQuality || 'Grade A',
            measuredMoisturePercent:
              measuredMoisturePercent !== undefined ? Number(measuredMoisturePercent) : null,
            verifier: req.user.id,
            verificationStatus: 'VERIFIED',
            verificationDate: new Date(),
            notes: notes || '',
          },
        },
        { new: true }
      );

      if (!report) {
        return res.status(404).json({ success: false, message: 'Lot not found' });
      }

      res.json({
        success: true,
        message: 'Quality verification report recorded',
        data: { report },
      });
    } catch (error) {
      next(error);
    }
  }
);

/** POST /api/quality/lots/:lotCode/retest – Request retest */
router.post('/lots/:lotCode/retest', authenticate, async (req, res, next) => {
  try {
    const report = await QualityReport.findOneAndUpdate(
      { lotCode: req.params.lotCode.toUpperCase() },
      {
        $set: {
          verificationStatus: 'RETEST_REQUESTED',
          notes: req.body.reason || 'Retest requested by participant',
        },
      },
      { new: true }
    );
    if (!report) return res.status(404).json({ success: false, message: 'Lot not found' });
    res.json({ success: true, message: 'Retest requested', data: { report } });
  } catch (error) {
    next(error);
  }
});

export default router;
