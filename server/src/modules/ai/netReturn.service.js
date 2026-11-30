/**
 * Deterministic Net-Return & Buyer Matching Engine.
 * All financial arithmetic is performed in deterministic backend code (never via an LLM).
 */
import CropListing from '../listings/listing.model.js';
import Auction from '../auctions/auction.model.js';
import Bid from '../bids/bid.model.js';
import BuyerProfile from '../buyers/buyerProfile.model.js';
import User from '../users/user.model.js';

/**
 * Estimate transport & handling cost per unit (INR) deterministically
 * based on delivery terms and state proximity.
 * Clearly labelled as an estimate.
 */
export const estimateSellingCostsPerUnit = ({
  farmerState,
  buyerState,
  deliveryTerms = 'Ex-Farm Pickup',
}) => {
  const sameState =
    farmerState && buyerState && farmerState.toLowerCase() === buyerState.toLowerCase();

  let transportCostPerUnit = 0;
  let handlingCostPerUnit = 20; // Estimated loading/weighing charge

  if (deliveryTerms === 'Ex-Farm Pickup') {
    transportCostPerUnit = 0; // Buyer arranges pickup
    handlingCostPerUnit = 15;
  } else if (deliveryTerms === 'Mandi Delivery') {
    transportCostPerUnit = 80;
    handlingCostPerUnit = 25;
  } else if (deliveryTerms === 'Shared Transport') {
    transportCostPerUnit = sameState ? 60 : 140;
    handlingCostPerUnit = 20;
  } else {
    transportCostPerUnit = sameState ? 90 : 220;
    handlingCostPerUnit = 25;
  }

  return {
    transportCostPerUnit,
    handlingCostPerUnit,
    totalEstimatedCostPerUnit: transportCostPerUnit + handlingCostPerUnit,
    costBasis: 'Estimated (depends on distance, vehicle capacity & loading)',
  };
};

/**
 * Compute deterministic net-return comparison across actual active bids
 * and/or matching registered buyers for a given crop & quantity.
 */
export const calculateNetReturnRecommendations = async ({
  listingId,
  crop,
  quantity = 100,
  unit = 'quintal',
  farmerState = '',
}) => {
  let targetCrop = crop;
  let targetQty = Number(quantity) || 100;
  let targetUnit = unit;
  let targetState = farmerState;
  let activeBids = [];

  if (listingId) {
    const listing = await CropListing.findById(listingId);
    if (listing) {
      targetCrop = listing.category || listing.cropName;
      targetQty = listing.quantity;
      targetUnit = listing.unit;
      targetState = listing.location?.state || farmerState;

      const auction = await Auction.findOne({ listing: listing._id }).sort({ createdAt: -1 });
      if (auction) {
        activeBids = await Bid.find({
          auction: auction._id,
          status: { $in: ['ACTIVE', 'OUTBID'] },
        })
          .populate('buyer', 'name state district isVerified')
          .sort({ amountPerUnit: -1 });
      }
    }
  }

  // 1. Evaluate actual live bids if present
  const bidRecommendations = activeBids.map((bid) => {
    const costs = estimateSellingCostsPerUnit({
      farmerState: targetState,
      buyerState: bid.buyer?.state,
      deliveryTerms: bid.deliveryTerms,
    });
    const netReturnPerUnit = bid.amountPerUnit - costs.totalEstimatedCostPerUnit;
    const totalEstimatedNetReturn = netReturnPerUnit * targetQty;

    return {
      sourceType: 'LIVE_BID',
      bidId: bid._id,
      buyerId: bid.buyer?._id,
      buyerName: bid.buyer?.name || 'Verified Buyer',
      buyerLocation: [bid.buyer?.district, bid.buyer?.state].filter(Boolean).join(', '),
      deliveryTerms: bid.deliveryTerms,
      grossPricePerUnit: bid.amountPerUnit,
      estimatedTransportCostPerUnit: costs.transportCostPerUnit,
      estimatedHandlingCostPerUnit: costs.handlingCostPerUnit,
      totalEstimatedCostPerUnit: costs.totalEstimatedCostPerUnit,
      netReturnPerUnit,
      totalEstimatedNetReturn,
      quantity: targetQty,
      unit: targetUnit,
    };
  });

  // 2. Also find registered buyers interested in this crop
  const buyerProfiles = await BuyerProfile.find({
    preferredCrops: new RegExp(targetCrop || 'Maize', 'i'),
  }).populate('user', 'name state district isVerified');

  const potentialBuyers = buyerProfiles
    .filter((bp) => bp.user && !bidRecommendations.some((b) => String(b.buyerId) === String(bp.user._id)))
    .map((bp) => {
      const sameState =
        targetState &&
        bp.user.state &&
        targetState.toLowerCase() === bp.user.state.toLowerCase();

      return {
        sourceType: 'REGISTERED_BUYER_MATCH',
        buyerId: bp.user._id,
        buyerName: bp.businessName || bp.user.name,
        buyerType: bp.buyerType,
        buyerLocation: [bp.user.district, bp.user.state].filter(Boolean).join(', '),
        reliabilityScore: bp.reliabilityScore,
        sameStateMatch: Boolean(sameState),
        preferredCrops: bp.preferredCrops,
        note: 'Registered buyer matching crop preference (no active bid placed yet)',
      };
    });

  // Sort live bids by highest totalEstimatedNetReturn
  bidRecommendations.sort((a, b) => b.totalEstimatedNetReturn - a.totalEstimatedNetReturn);

  return {
    crop: targetCrop,
    quantity: targetQty,
    unit: targetUnit,
    farmerState: targetState,
    bestNetReturnOffer: bidRecommendations[0] || null,
    bidComparisons: bidRecommendations,
    matchingBuyers: potentialBuyers,
    disclaimer:
      'Net-return figures use deterministic arithmetic. Transport and handling charges are estimates unless finalized with a transporter.',
  };
};
