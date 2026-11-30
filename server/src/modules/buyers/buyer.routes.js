/**
 * Buyer profile routes
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  getMyBuyerProfile,
  updateMyBuyerProfile,
  getBuyerById,
} from './buyer.controller.js';

const router = Router();

router.get('/profile', authenticate, authorize('buyer'), getMyBuyerProfile);

router.put(
  '/profile',
  authenticate,
  authorize('buyer'),
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email address'),
    body('buyerType')
      .optional()
      .isIn(['wholesaler', 'retailer', 'processor', 'exporter', 'fpo', 'consumer'])
      .withMessage('Invalid buyer type'),
    body('preferredCrops').optional().isArray().withMessage('Preferred crops must be an array'),
    body('operatingStates').optional().isArray().withMessage('Operating states must be an array'),
  ],
  validate,
  updateMyBuyerProfile
);

router.get('/:id', authenticate, getBuyerById);

export default router;
