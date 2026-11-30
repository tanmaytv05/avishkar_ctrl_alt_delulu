/**
 * Farmer profile controller – get, update, and public view.
 */
import User from '../users/user.model.js';
import FarmerProfile from './farmerProfile.model.js';

/** Calculate combined profile completion for a farmer (User + FarmerProfile) */
const calculateFarmerCompletion = (user, profile) => {
  const checks = [
    Boolean(user.name),
    Boolean(user.mobile),
    Boolean(user.state),
    Boolean(user.district),
    Boolean(user.village),
    Boolean(user.preferredLanguage),
    Boolean(user.isVerified),
    Boolean(profile?.farmSizeAcres > 0),
    Boolean(profile?.primaryCrops?.length > 0),
    Boolean(profile?.farmingType),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

/** GET /api/farmers/profile – logged-in farmer's full profile */
export const getMyFarmerProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let profile = await FarmerProfile.findOne({ user: user._id });
    if (!profile) {
      profile = await FarmerProfile.create({ user: user._id });
    }

    const completionPercentage = calculateFarmerCompletion(user, profile);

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

/** PUT /api/farmers/profile – update logged-in farmer's profile */
export const updateMyFarmerProfile = async (req, res, next) => {
  try {
    const {
      name,
      state,
      district,
      village,
      preferredLanguage,
      languageSettings,
      farmSizeAcres,
      farmingType,
      irrigationType,
      soilType,
      primaryCrops,
      fpoMember,
      fpoName,
      bio,
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name !== undefined) user.name = name;
    if (state !== undefined) user.state = state;
    if (district !== undefined) user.district = district;
    if (village !== undefined) user.village = village;
    if (preferredLanguage !== undefined) user.preferredLanguage = preferredLanguage;
    if (languageSettings !== undefined) {
      user.languageSettings = {
        ...user.languageSettings?.toObject?.() || user.languageSettings,
        ...languageSettings,
      };
    }

    let profile = await FarmerProfile.findOne({ user: user._id });
    if (!profile) {
      profile = new FarmerProfile({ user: user._id });
    }

    if (farmSizeAcres !== undefined) profile.farmSizeAcres = Number(farmSizeAcres);
    if (farmingType !== undefined) profile.farmingType = farmingType;
    if (irrigationType !== undefined) profile.irrigationType = irrigationType;
    if (soilType !== undefined) profile.soilType = soilType;
    if (primaryCrops !== undefined) profile.primaryCrops = primaryCrops;
    if (fpoMember !== undefined) profile.fpoMember = Boolean(fpoMember);
    if (fpoName !== undefined) profile.fpoName = fpoName;
    if (bio !== undefined) profile.bio = bio;

    const completionPercentage = calculateFarmerCompletion(user, profile);
    user.profileCompleted = completionPercentage >= 80;

    await Promise.all([user.save(), profile.save()]);

    res.json({
      success: true,
      message: 'Farmer profile updated successfully',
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

/** GET /api/farmers/:id – public safe farmer profile for buyers */
export const getFarmerById = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'farmer', isActive: true })
      .select('name state district village preferredLanguage isVerified createdAt');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    const profile = await FarmerProfile.findOne({ user: user._id })
      .select('farmSizeAcres farmingType irrigationType primaryCrops fpoMember fpoName bio');

    res.json({
      success: true,
      data: { user, profile },
    });
  } catch (error) {
    next(error);
  }
};
