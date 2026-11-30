/**
 * CropListing controller – CRUD, search/filter, and atomic reservation.
 */
import CropListing from './listing.model.js';
import User from '../users/user.model.js';

/** POST /api/listings – Create a new crop listing (farmer/fpo) */
export const createListing = async (req, res, next) => {
  try {
    const {
      cropName,
      category,
      variety,
      quantity,
      unit,
      expectedPrice,
      minimumAcceptablePrice,
      qualityGrade,
      declaredMoisturePercent,
      images,
      harvestDate,
      location,
      storageConditions,
      expiresAt,
    } = req.body;

    if (Number(minimumAcceptablePrice) > Number(expectedPrice)) {
      return res.status(400).json({
        success: false,
        message: 'Minimum acceptable price cannot exceed expected price',
      });
    }

    // Fall back to user's registered state/district if not explicitly passed
    const user = await User.findById(req.user.id).select('state district village');
    const resolvedLocation = {
      state: location?.state || user?.state || '',
      district: location?.district || user?.district || '',
      village: location?.village || user?.village || '',
      pickupInstructions: location?.pickupInstructions || '',
    };

    if (!resolvedLocation.state || !resolvedLocation.district) {
      return res.status(400).json({
        success: false,
        message: 'State and district are required for pickup location',
      });
    }

    const listing = await CropListing.create({
      farmer: req.user.id,
      cropName,
      category,
      variety,
      quantity: Number(quantity),
      unit: unit || 'quintal',
      expectedPrice: Number(expectedPrice),
      minimumAcceptablePrice: Number(minimumAcceptablePrice),
      qualityGrade: qualityGrade || 'Standard',
      declaredMoisturePercent:
        declaredMoisturePercent !== undefined && declaredMoisturePercent !== ''
          ? Number(declaredMoisturePercent)
          : undefined,
      images: Array.isArray(images) ? images : [],
      harvestDate: harvestDate || undefined,
      location: resolvedLocation,
      storageConditions,
      expiresAt: expiresAt || undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Crop listing published successfully',
      data: { listing },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/listings – Browse & filter marketplace listings */
export const getListings = async (req, res, next) => {
  try {
    const {
      q,
      category,
      state,
      district,
      qualityGrade,
      minQty,
      maxPrice,
      status,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};

    // Default to active/available listings unless explicitly filtered
    filter.status = status || { $in: ['AVAILABLE', 'ACTIVE_AUCTION'] };

    if (category) filter.category = category;
    if (state) filter['location.state'] = new RegExp(`^${state}$`, 'i');
    if (district) filter['location.district'] = new RegExp(district, 'i');
    if (qualityGrade) filter.qualityGrade = qualityGrade;

    if (minQty) filter.quantity = { $gte: Number(minQty) };
    if (maxPrice) filter.expectedPrice = { $lte: Number(maxPrice) };

    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [
        { cropName: regex },
        { variety: regex },
        { category: regex },
        { 'location.district': regex },
        { 'location.state': regex },
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      price_asc: { expectedPrice: 1 },
      price_desc: { expectedPrice: -1 },
      qty_desc: { quantity: -1 },
    };
    const sortBy = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      CropListing.find(filter)
        .populate('farmer', 'name state district village preferredLanguage isVerified')
        .sort(sortBy)
        .skip(skip)
        .limit(limitNum),
      CropListing.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        listings,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/listings/my – Get logged-in farmer's listings */
export const getMyListings = async (req, res, next) => {
  try {
    const listings = await CropListing.find({ farmer: req.user.id })
      .populate('reservedBy', 'name state district')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { listings },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/listings/:id – Get single listing detail */
export const getListingById = async (req, res, next) => {
  try {
    const listing = await CropListing.findById(req.params.id)
      .populate('farmer', 'name state district village preferredLanguage isVerified createdAt')
      .populate('reservedBy', 'name state district');

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    res.json({
      success: true,
      data: { listing },
    });
  } catch (error) {
    next(error);
  }
};

/** PATCH /api/listings/:id – Update listing (owner or admin) */
export const updateListing = async (req, res, next) => {
  try {
    const listing = await CropListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    const isOwner = listing.farmer.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this listing' });
    }

    if (['SOLD', 'CANCELLED'].includes(listing.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot modify a listing with status ${listing.status}`,
      });
    }

    const allowedFields = [
      'cropName',
      'category',
      'variety',
      'quantity',
      'unit',
      'expectedPrice',
      'minimumAcceptablePrice',
      'qualityGrade',
      'declaredMoisturePercent',
      'storageConditions',
      'location',
      'status',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        listing[field] = req.body[field];
      }
    }

    if (listing.minimumAcceptablePrice > listing.expectedPrice) {
      return res.status(400).json({
        success: false,
        message: 'Minimum acceptable price cannot exceed expected price',
      });
    }

    await listing.save();

    res.json({
      success: true,
      message: 'Listing updated successfully',
      data: { listing },
    });
  } catch (error) {
    next(error);
  }
};

/** DELETE /api/listings/:id – Cancel listing safely */
export const cancelListing = async (req, res, next) => {
  try {
    const listing = await CropListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    const isOwner = listing.farmer.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this listing' });
    }

    if (['SOLD', 'ACTIVE_AUCTION'].includes(listing.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel listing while status is ${listing.status}`,
      });
    }

    listing.status = 'CANCELLED';
    await listing.save();

    res.json({
      success: true,
      message: 'Listing cancelled',
      data: { listing },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/listings/:id/reserve – Atomically reserve an AVAILABLE lot for a buyer.
 * Prevents multiple buyers from reserving the same lot simultaneously.
 */
export const reserveListing = async (req, res, next) => {
  try {
    const listing = await CropListing.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'AVAILABLE',
        farmer: { $ne: req.user.id },
      },
      {
        $set: {
          status: 'RESERVED',
          reservedBy: req.user.id,
          reservedAt: new Date(),
        },
      },
      { new: true }
    ).populate('farmer', 'name state district village');

    if (!listing) {
      return res.status(409).json({
        success: false,
        message: 'Listing is no longer available for reservation',
      });
    }

    res.json({
      success: true,
      message: 'Lot reserved successfully',
      data: { listing },
    });
  } catch (error) {
    next(error);
  }
};
