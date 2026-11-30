/**
 * Market Data controller – government mandi prices, MSP references, and forecasts.
 */
import MarketPrice from './marketPrice.model.js';
import CropListing from '../listings/listing.model.js';
import Bid from '../bids/bid.model.js';
import {
  MSP_REFERENCE,
  ensureSeedMarketPrices,
  buildPriceTrendAndForecast,
} from './marketData.service.js';

/** GET /api/market-data/prices */
export const getMarketPrices = async (req, res, next) => {
  try {
    await ensureSeedMarketPrices();

    const { crop, state } = req.query;
    const filter = {};
    if (crop) filter.crop = new RegExp(`^${crop}$`, 'i');
    if (state) filter.state = new RegExp(state, 'i');

    const prices = await MarketPrice.find(filter).sort({ state: 1, modalPrice: -1 });

    res.json({
      success: true,
      data: {
        prices,
        mspReference: crop ? MSP_REFERENCE[crop] || null : MSP_REFERENCE,
        disclaimer:
          'MSP is a government support-price reference, not a guaranteed purchase price from private buyers. Sample mandi data is clearly labelled.',
      },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/market-data/insights */
export const getMarketInsights = async (req, res, next) => {
  try {
    await ensureSeedMarketPrices();

    const crop = req.query.crop || 'Maize';
    const state = req.query.state || '';

    const filter = { crop: new RegExp(`^${crop}$`, 'i') };
    if (state) filter.state = new RegExp(state, 'i');

    let mandiPrices = await MarketPrice.find(filter).sort({ modalPrice: -1 });
    if (mandiPrices.length === 0 && state) {
      // Fallback to all-India records for this crop if state has no entries
      mandiPrices = await MarketPrice.find({ crop: new RegExp(`^${crop}$`, 'i') }).sort({
        modalPrice: -1,
      });
    }

    const avgModal =
      mandiPrices.length > 0
        ? Math.round(mandiPrices.reduce((s, p) => s + p.modalPrice, 0) / mandiPrices.length)
        : null;

    // Fetch actual AgriConnect AI live bids for this crop
    const listingsForCrop = await CropListing.find({
      category: new RegExp(`^${crop}$`, 'i'),
      status: { $in: ['AVAILABLE', 'ACTIVE_AUCTION'] },
    }).select('_id expectedPrice');

    const listingIds = listingsForCrop.map((l) => l._id);
    const activeBids = await Bid.find({
      listing: { $in: listingIds },
      status: { $in: ['ACTIVE', 'OUTBID'] },
    })
      .sort({ amountPerUnit: -1 })
      .limit(10);

    const highestPlatformBid = activeBids.length > 0 ? activeBids[0].amountPerUnit : null;
    const trendAndForecast = avgModal ? buildPriceTrendAndForecast(avgModal) : null;

    res.json({
      success: true,
      data: {
        crop,
        msp: MSP_REFERENCE[crop] || null,
        mandiSummary: {
          averageModalPrice: avgModal,
          highestMandiMarket: mandiPrices[0] || null,
          marketsCount: mandiPrices.length,
          source: mandiPrices[0]?.source || 'AGMARKNET Reference Dataset (Demo/Sample)',
          isSampleData: mandiPrices[0]?.isSampleData ?? true,
          lastUpdated: mandiPrices[0]?.updatedAt || new Date(),
        },
        mandiPrices,
        platformBidsSummary: {
          activeListingsCount: listingsForCrop.length,
          activeBidsCount: activeBids.length,
          highestPlatformBid,
        },
        trendAndForecast,
        priceDistinctionNote:
          'MSP (Gov reference) ≠ Mandi Modal Price ≠ Farmer Expected Price ≠ AgriConnect AI Buyer Bid.',
      },
    });
  } catch (error) {
    next(error);
  }
};
