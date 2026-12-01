/**
 * User model – core schema for all user roles.
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
    },
    password: {
      type: String,
      minlength: 6,
      select: false, // Not returned by default in queries
    },
    role: {
      type: String,
      enum: ['farmer', 'buyer', 'company', 'verifier', 'transporter', 'fpo', 'admin'],
      default: 'farmer',
    },
    state: { type: String, trim: true },
    district: { type: String, trim: true },
    village: { type: String, trim: true },
    preferredLanguage: { type: String, default: 'en' },
    languageSettings: {
      voiceEnabled: { type: Boolean, default: true },
      autoTranslate: { type: Boolean, default: true },
      easyMode: { type: Boolean, default: false },
      audioPlaybackEnabled: { type: Boolean, default: true },
    },
    profileCompleted: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    avatar: { type: String },

    // OTP fields (transient – not for long-term storage)
    otp: { type: String, select: false },
    otpExpiry: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpLastSentAt: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ state: 1, district: 1 });
// Note: mobile already has unique:true in the schema definition, so no extra index needed here.

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Profile completion percentage
userSchema.virtual('profileCompletion').get(function () {
  const fields = ['name', 'mobile', 'state', 'district', 'village', 'preferredLanguage'];
  const filled = fields.filter((f) => this[f] && String(this[f]).trim() !== '').length;
  return Math.round((filled / fields.length) * 100);
});

const User = mongoose.model('User', userSchema);

export default User;
