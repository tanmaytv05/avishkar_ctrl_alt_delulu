/**
 * Auth routes
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { register, login, verifyOtp, getMe, sendOtp, updateLanguagePreference } from './auth.controller.js';

const router = Router();

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('mobile')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
    body('role')
      .optional()
      .isIn(['farmer', 'buyer', 'company', 'verifier', 'transporter', 'fpo'])
      .withMessage('Invalid role'),
    body('preferredLanguage').optional().isString(),
  ],
  validate,
  register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('mobile')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
  ],
  validate,
  login
);

// POST /api/auth/verify-otp
router.post(
  '/verify-otp',
  [
    body('mobile').trim().notEmpty().withMessage('Mobile number is required'),
    body('otp').trim().notEmpty().withMessage('OTP is required'),
  ],
  validate,
  verifyOtp
);

// POST /api/auth/send-otp
router.post(
  '/send-otp',
  [
    body('mobile')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
  ],
  validate,
  sendOtp
);

// GET /api/auth/me – protected
router.get('/me', authenticate, getMe);

// PATCH /api/auth/language-preference – protected
router.patch(
  '/language-preference',
  authenticate,
  [
    body('preferredLanguage').optional().isString().trim(),
    body('voiceEnabled').optional().isBoolean(),
    body('autoTranslate').optional().isBoolean(),
    body('easyMode').optional().isBoolean(),
    body('audioPlaybackEnabled').optional().isBoolean(),
  ],
  validate,
  updateLanguagePreference
);

export default router;
