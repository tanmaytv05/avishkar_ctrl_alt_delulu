/**
 * Buyer profile controller – get, update, and public view.
 */
import User from '../users/user.model.js';
import BuyerProfile from './buyerProfile.model.js';

/** Calculate combined profile completion for a buyer */
const calculateBuyerCompletion = (user, profile) => {
  const checks = [
    Boolean(user.name),
    Boolean(user.mobile),
    Boolean(user.state),
    Boolean(user.district),
    Boolean(user.isVerified),
    Boolean(profile?.businessName),
    Boolean(profile?.buyerType),
    Boolean(profile?.preferredCrops?.length > 0),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

/** GET /api/buyers/profile */
export const getMyBuyerProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let profile = await BuyerProfile.findOne({ user: user._id });
    if (!profile) {
      profile = await BuyerProfile.create({ user: user._id });
    }

    const completionPercentage = calculateBuyerCompletion(user, profile);

    res.json({
      success: true,
      data: {
        user,
        profile,
        completionPercentage,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** PUT /api/buyers/profile */
export const updateMyBuyerProfile = async (req, res, next) => {
  try {
    const {
      name,
      email,
      state,
      district,
      preferredLanguage,
      languageSettings,
      businessName,
      buyerType,
      preferredCrops,
      operatingStates,
      averageMonthlyVolumeQuintals,
      bio,
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (state !== undefined) user.state = state;
    if (district !== undefined) user.district = district;
    if (preferredLanguage !== undefined) user.preferredLanguage = preferredLanguage;
    if (languageSettings !== undefined) {
      user.languageSettings = {
        ...user.languageSettings?.toObject?.() || user.languageSettings,
        ...languageSettings,
      };
    }

    let profile = await BuyerProfile.findOne({ user: user._id });
    if (!profile) {
      profile = new BuyerProfile({ user: user._id });
    }

    if (businessName !== undefined) profile.businessName = businessName;
    if (buyerType !== undefined) profile.buyerType = buyerType;
    if (preferredCrops !== undefined) profile.preferredCrops = preferredCrops;
    if (operatingStates !== undefined) profile.operatingStates = operatingStates;
    if (averageMonthlyVolumeQuintals !== undefined) {
      profile.averageMonthlyVolumeQuintals = Number(averageMonthlyVolumeQuintals);
    }
    if (bio !== undefined) profile.bio = bio;

    const completionPercentage = calculateBuyerCompletion(user, profile);
    user.profileCompleted = completionPercentage >= 80;

    await Promise.all([user.save(), profile.save()]);

    res.json({
      success: true,
      message: 'Buyer profile updated successfully',
      data: {
        user,
        profile,
        completionPercentage,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/buyers/:id – public safe buyer profile */
export const getBuyerById = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'buyer', isActive: true })
      .select('name state district preferredLanguage isVerified createdAt');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Buyer not found' });
    }

    const profile = await BuyerProfile.findOne({ user: user._id })
      .select('businessName buyerType preferredCrops operatingStates verificationStatus reliabilityScore bio');

    res.json({
      success: true,
      data: { user, profile },
    });
  } catch (error) {
    next(error);
  }
};
