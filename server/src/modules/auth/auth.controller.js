/**
 * Auth controller – register, login, OTP verification.
 */
import jwt from 'jsonwebtoken';
import config from '../../config/env.js';
import User from '../users/user.model.js';
import { generateOtp, hashOtp, verifyOtpHash, sendOtpSms } from './otp.service.js';

const ALLOWED_REGISTER_ROLES = ['farmer', 'buyer', 'fpo', 'transporter', 'verifier'];
const MAX_OTP_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;

/** Generate JWT */
const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, name: user.name },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
};

/** POST /api/auth/register */
export const register = async (req, res, next) => {
  try {
    const { name, mobile, password, role, state, district, village, preferredLanguage } = req.body;

    // Check for existing user
    const existing = await User.findOne({ mobile });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Mobile number already registered' });
    }

    const safeRole = ALLOWED_REGISTER_ROLES.includes(role) ? role : 'farmer';
    const rawOtp = generateOtp();

    const user = await User.create({
      name,
      mobile,
      password: password || undefined,
      role: safeRole,
      state,
      district,
      village,
      preferredLanguage: preferredLanguage || 'en',
      otp: hashOtp(rawOtp),
      otpExpiry: new Date(Date.now() + config.OTP_EXPIRY_MINUTES * 60 * 1000),
      otpAttempts: 0,
      otpLastSentAt: new Date(),
    });

    const smsResult = await sendOtpSms({ mobile, otp: rawOtp });
    const token = signToken(user);

    res.status(201).json({
      success: true,
      message:
        smsResult.deliveredVia === 'sms'
          ? 'Registration successful. Enter the 6-digit OTP sent via SMS.'
          : 'Registration successful. Enter the 6-digit verification OTP shown below.',
      data: {
        user: {
          id: user._id,
          name: user.name,
          mobile: user.mobile,
          role: user.role,
          state: user.state,
          district: user.district,
          preferredLanguage: user.preferredLanguage,
          profileCompletion: user.profileCompletion,
        },
        token,
        deliveryMode: smsResult.deliveredVia,
        otpPreview: smsResult.deliveredVia === 'in-app-fallback' ? rawOtp : undefined,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auth/login */
export const login = async (req, res, next) => {
  try {
    const { mobile, password } = req.body;

    const user = await User.findOne({ mobile }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // If the user has a password, verify it; otherwise allow OTP-only login
    if (user.password) {
      const isMatch = await user.comparePassword(password || '');
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    const token = signToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          mobile: user.mobile,
          role: user.role,
          state: user.state,
          district: user.district,
          preferredLanguage: user.preferredLanguage,
          isVerified: user.isVerified,
          profileCompletion: user.profileCompletion,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auth/verify-otp */
export const verifyOtp = async (req, res, next) => {
  try {
    const { mobile, otp } = req.body;

    const user = await User.findOne({ mobile }).select('+otp +otpExpiry +otpAttempts');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.otp) {
      return res.status(400).json({ success: false, message: 'No active OTP. Please request a new OTP.' });
    }

    if (user.otpExpiry && user.otpExpiry < new Date()) {
      user.otp = undefined;
      user.otpExpiry = undefined;
      user.otpAttempts = 0;
      await user.save();
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new OTP.' });
    }

    if (!verifyOtpHash(otp, user.otp)) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
        user.otp = undefined;
        user.otpExpiry = undefined;
        user.otpAttempts = 0;
        await user.save();
        return res.status(429).json({
          success: false,
          message: 'Too many incorrect attempts. Please request a new OTP.',
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP (${MAX_OTP_ATTEMPTS - user.otpAttempts} attempts remaining)`,
      });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    user.otpAttempts = 0;
    await user.save();

    const token = signToken(user);

    res.json({
      success: true,
      message: 'OTP verified successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          mobile: user.mobile,
          role: user.role,
          isVerified: user.isVerified,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/auth/me */
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auth/send-otp – request a fresh OTP for verification or OTP login */
export const sendOtp = async (req, res, next) => {
  try {
    const { mobile } = req.body;
    const user = await User.findOne({ mobile }).select('+otpLastSentAt');
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found for this mobile number' });
    }

    if (user.otpLastSentAt && Date.now() - user.otpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - user.otpLastSentAt.getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec}s before requesting another OTP.`,
      });
    }

    const rawOtp = generateOtp();
    user.otp = hashOtp(rawOtp);
    user.otpExpiry = new Date(Date.now() + config.OTP_EXPIRY_MINUTES * 60 * 1000);
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();
    await user.save();

    const smsResult = await sendOtpSms({ mobile, otp: rawOtp });

    res.json({
      success: true,
      message:
        smsResult.deliveredVia === 'sms'
          ? `OTP sent via SMS to +91 ${mobile}`
          : 'New 6-digit verification OTP generated.',
      data: {
        deliveryMode: smsResult.deliveredVia,
        otpPreview: smsResult.deliveredVia === 'in-app-fallback' ? rawOtp : undefined,
        expiresInMinutes: config.OTP_EXPIRY_MINUTES,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** PATCH /api/auth/language-preference – update preferred language and accessibility settings */
export const updateLanguagePreference = async (req, res, next) => {
  try {
    const { preferredLanguage, voiceEnabled, autoTranslate, easyMode, audioPlaybackEnabled } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (preferredLanguage !== undefined) {
      user.preferredLanguage = preferredLanguage;
    }

    const currentSettings = user.languageSettings?.toObject?.() || user.languageSettings || {};
    user.languageSettings = {
      ...currentSettings,
      ...(voiceEnabled !== undefined && { voiceEnabled: Boolean(voiceEnabled) }),
      ...(autoTranslate !== undefined && { autoTranslate: Boolean(autoTranslate) }),
      ...(easyMode !== undefined && { easyMode: Boolean(easyMode) }),
      ...(audioPlaybackEnabled !== undefined && { audioPlaybackEnabled: Boolean(audioPlaybackEnabled) }),
    };

    await user.save();

    res.json({
      success: true,
      message: 'Language preferences updated',
      data: {
        preferredLanguage: user.preferredLanguage,
        languageSettings: user.languageSettings,
      },
    });
  } catch (error) {
    next(error);
  }
};
