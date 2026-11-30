/**
 * CropListing routes
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { CROP_CATEGORIES } from './listing.model.js';
import {
  createListing,
  getListings,
  getMyListings,
  getListingById,
  updateListing,
  cancelListing,
  reserveListing,
} from './listing.controller.js';

const router = Router();

// Public/Authenticated marketplace browse
router.get('/', getListings);

// Farmer/FPO own listings (must come before /:id)
router.get('/my', authenticate, authorize('farmer', 'fpo', 'admin'), getMyListings);

// Single listing detail
router.get('/:id', getListingById);

// Create listing (farmer / fpo)
router.post(
  '/',
  authenticate,
  authorize('farmer', 'fpo', 'admin'),
  [
    body('cropName').trim().notEmpty().withMessage('Crop name is required'),
    body('category').isIn(CROP_CATEGORIES).withMessage('Invalid crop category'),
    body('quantity').isFloat({ min: 0.1 }).withMessage('Quantity must be greater than 0'),
    body('unit').optional().isIn(['quintal', 'kg', 'ton']).withMessage('Invalid unit'),
    body('expectedPrice').isFloat({ min: 1 }).withMessage('Expected price must be positive'),
    body('minimumAcceptablePrice')
      .isFloat({ min: 1 })
      .withMessage('Minimum acceptable price must be positive'),
    body('qualityGrade')
      .optional()
      .isIn(['A', 'B', 'C', 'Standard', 'Organic'])
      .withMessage('Invalid quality grade'),
  ],
  validate,
  createListing
);

// Update listing
router.patch('/:id', authenticate, updateListing);

// Cancel listing
router.delete('/:id', authenticate, cancelListing);

// Atomic lot reservation by buyer
router.post('/:id/reserve', authenticate, authorize('buyer', 'fpo', 'company'), reserveListing);

export default router;
