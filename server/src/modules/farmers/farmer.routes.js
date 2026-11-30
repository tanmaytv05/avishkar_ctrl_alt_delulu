/**
 * Farmer profile routes
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  getMyFarmerProfile,
  updateMyFarmerProfile,
  getFarmerById,
} from './farmer.controller.js';

const router = Router();

router.get('/profile', authenticate, authorize('farmer'), getMyFarmerProfile);

router.put(
  '/profile',
  authenticate,
  authorize('farmer'),
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('farmSizeAcres').optional().isFloat({ min: 0 }).withMessage('Farm size must be 0 or more'),
    body('farmingType')
      .optional()
      .isIn(['conventional', 'organic', 'natural', 'mixed'])
      .withMessage('Invalid farming type'),
    body('irrigationType')
      .optional()
      .isIn(['rainfed', 'canal', 'borewell', 'drip', 'sprinkler', 'mixed'])
      .withMessage('Invalid irrigation type'),
    body('primaryCrops').optional().isArray().withMessage('Primary crops must be an array'),
  ],
  validate,
  updateMyFarmerProfile
);

router.get('/:id', authenticate, getFarmerById);

export default router;
