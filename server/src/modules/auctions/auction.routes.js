/**
 * Auction routes
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createAuction,
  getAuctions,
  getAuctionById,
  getAuctionBids,
  placeBid,
  acceptBid,
  rejectBid,
} from './auction.controller.js';

const router = Router();

router.get('/', getAuctions);
router.get('/:id', getAuctionById);
router.get('/:id/bids', getAuctionBids);

router.post(
  '/',
  authenticate,
  authorize('farmer', 'fpo', 'admin'),
  [
    body('listingId').notEmpty().withMessage('Listing ID is required'),
    body('endTime').isISO8601().withMessage('Valid endTime ISO date is required'),
    body('startingPrice').optional().isFloat({ min: 1 }),
    body('minBidIncrement').optional().isFloat({ min: 1 }),
  ],
  validate,
  createAuction
);

router.post(
  '/:id/bids',
  authenticate,
  authorize('buyer', 'fpo', 'company'),
  [
    body('amountPerUnit').isFloat({ min: 1 }).withMessage('Bid amount must be positive'),
    body('deliveryTerms').optional().isString().trim(),
  ],
  validate,
  placeBid
);

router.post('/:id/accept-bid', authenticate, authorize('farmer', 'fpo', 'admin'), acceptBid);
router.post(
  '/:id/reject-bid',
  authenticate,
  authorize('farmer', 'fpo', 'admin'),
  [body('bidId').notEmpty().withMessage('bidId is required')],
  validate,
  rejectBid
);

export default router;
