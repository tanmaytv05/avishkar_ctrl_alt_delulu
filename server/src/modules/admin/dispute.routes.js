/**
 * Dispute routes – accessible to all authenticated participants (farmers, buyers, etc.).
 */
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticate } from '../../middleware/auth.js';
import Dispute from './dispute.model.js';

const router = Router();

/** POST /api/disputes – Raise a new dispute */
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { transactionId, category, description, evidenceNotes } = req.body;
    if (!category || !description?.trim()) {
      return res.status(400).json({ success: false, message: 'Category and description are required' });
    }

    const dispute = await Dispute.create({
      disputeCode: `DSP-${uuidv4().slice(0, 8).toUpperCase()}`,
      raisedBy: req.user.id,
      transaction: transactionId || null,
      category,
      description: description.trim(),
      evidenceNotes: evidenceNotes || '',
      auditHistory: [
        { action: 'DISPUTE_OPENED', actor: req.user.id, note: 'Submitted by user' },
      ],
    });

    res.status(201).json({ success: true, message: 'Dispute submitted', data: { dispute } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/disputes/my – View user's own disputes */
router.get('/my', authenticate, async (req, res, next) => {
  try {
    const disputes = await Dispute.find({ raisedBy: req.user.id })
      .populate('transaction', 'transactionCode cropName totalAmount')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { disputes } });
  } catch (error) {
    next(error);
  }
});

export default router;
