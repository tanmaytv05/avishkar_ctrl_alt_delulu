/**
 * Auth controller – register, login, OTP verification.
 */
import jwt from 'jsonwebtoken';
import config from '../../config/env.js';
import User from '../users/user.model.js';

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

    const user = await User.create({
      name,
      mobile,
      password: password || undefined,
      role: role || 'farmer',
      state,
      district,
      village,
      preferredLanguage: preferredLanguage || 'en',
    });

    // Generate a demo OTP (in production, send SMS via provider)
    user.otp = config.DEMO_OTP;
    user.otpExpiry = new Date(Date.now() + config.OTP_EXPIRY_MINUTES * 60 * 1000);
    await user.save();

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Use the demo OTP to verify.',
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
        demoOtp: config.NODE_ENV === 'development' ? config.DEMO_OTP : undefined,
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

    const user = await User.findOne({ mobile }).select('+otp +otpExpiry');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.otp || user.otp !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    if (user.otpExpiry && user.otpExpiry < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP has expired' });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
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
    const user = await User.findOne({ mobile });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found for this mobile number' });
    }

    user.otp = config.DEMO_OTP;
    user.otpExpiry = new Date(Date.now() + config.OTP_EXPIRY_MINUTES * 60 * 1000);
    await user.save();

    res.json({
      success: true,
      message: 'OTP sent successfully (demo mode)',
      data: {
        demoOtp: config.NODE_ENV === 'development' ? config.DEMO_OTP : undefined,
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
