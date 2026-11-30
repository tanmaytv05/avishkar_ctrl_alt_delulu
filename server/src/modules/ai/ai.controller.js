/**
 * AI Controller – Conversational Agricultural Assistant, Buyer Recommendations, and Market Insights.
 */
import config from '../../config/env.js';
import CropListing from '../listings/listing.model.js';
import Auction from '../auctions/auction.model.js';
import MarketPrice from '../market-data/marketPrice.model.js';
import { MSP_REFERENCE, ensureSeedMarketPrices } from '../market-data/marketData.service.js';
import { calculateNetReturnRecommendations } from './netReturn.service.js';

/** Extract crop keyword from user message */
const detectCropFromMessage = (text) => {
  const crops = ['Maize', 'Rice', 'Wheat', 'Tomato', 'Onion', 'Cotton', 'Sugarcane', 'Potato', 'Pulses'];
  const lower = text.toLowerCase();
  return crops.find((c) => lower.includes(c.toLowerCase())) || null;
};

/** POST /api/ai/recommend-buyers */
export const recommendBuyers = async (req, res, next) => {
  try {
    const { listingId, crop, quantity, unit, farmerState } = req.body;
    const result = await calculateNetReturnRecommendations({
      listingId,
      crop: crop || 'Maize',
      quantity: quantity || 100,
      unit: unit || 'quintal',
      farmerState: farmerState || '',
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/ai/chat – Grounded AI Agricultural Assistant */
export const chatWithAssistant = async (req, res, next) => {
  try {
    const { message, listingId } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    await ensureSeedMarketPrices();

    // Gather real backend context
    const detectedCrop = detectCropFromMessage(message) || 'Maize';
    const [userListings, mandiPrices, netReturnData] = await Promise.all([
      CropListing.find({ farmer: req.user.id }).sort({ createdAt: -1 }).limit(5),
      MarketPrice.find({ crop: new RegExp(`^${detectedCrop}$`, 'i') }).sort({ modalPrice: -1 }).limit(4),
      calculateNetReturnRecommendations({
        listingId: listingId || undefined,
        crop: detectedCrop,
        quantity: 100,
        unit: 'quintal',
      }),
    ]);

    const mspInfo = MSP_REFERENCE[detectedCrop] || null;

    // Build grounded context summary
    const contextSummary = {
      userRole: req.user.role,
      userName: req.user.name,
      detectedCrop,
      mspReference: mspInfo,
      mandiReferencePrices: mandiPrices.map((p) => ({
        market: p.market,
        state: p.state,
        min: p.minPrice,
        modal: p.modalPrice,
        max: p.maxPrice,
        source: p.source,
      })),
      userListingsCount: userListings.length,
      matchingBuyersCount: netReturnData.matchingBuyers.length,
      liveBidComparisons: netReturnData.bidComparisons,
    };

    // If GEMINI_API_KEY is configured, call Gemini API
    if (config.GEMINI_API_KEY) {
      try {
        const systemPrompt = `You are AgriConnect AI, a helpful agricultural trading assistant for Indian farmers.
Rules:
1. Only cite prices, bids, and buyers present in the provided JSON context. Never invent live prices or buyer offers.
2. Clearly distinguish Government MSP (support reference, not guaranteed private price) from Mandi modal prices and AgriConnect AI buyer bids.
3. Never invent unsafe pesticide or chemical dosages; advise consulting a local Krishi Vigyan Kendra (KVK) for chemical advice.
4. Keep your response concise, practical, and easy to read.

Context JSON:
${JSON.stringify(contextSummary, null, 2)}`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${config.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: `${systemPrompt}\n\nUser question: ${message}` }],
                },
              ],
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const reply =
            geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
            'Unable to generate response.';
          return res.json({
            success: true,
            data: {
              reply,
              poweredBy: 'gemini-2.0-flash',
              contextUsed: contextSummary,
            },
          });
        }
      } catch (err) {
        console.warn('Gemini API fallback triggered:', err.message);
      }
    }

    // Deterministic grounded fallback when GEMINI_API_KEY is not configured
    const lines = [];
    lines.push(`Hello ${req.user.name}! Here is what I found for **${detectedCrop}** using AgriConnect AI data:`);

    if (mspInfo) {
      lines.push(
        `\n- **Government MSP Reference:** ₹${mspInfo.mspPrice}/quintal (${mspInfo.season}, ${mspInfo.agency}). *Note: MSP is a support-price reference, not a guaranteed private buyer price.*`
      );
    }

    if (mandiPrices.length > 0) {
      const top = mandiPrices[0];
      lines.push(
        `- **Top Reference Mandi (${top.source}):** ${top.market}, ${top.state} — Modal ₹${top.modalPrice}/quintal (Range: ₹${top.minPrice}–₹${top.maxPrice}).`
      );
    }

    if (netReturnData.bestNetReturnOffer) {
      const best = netReturnData.bestNetReturnOffer;
      lines.push(
        `- **Best Live Net-Return Bid:** ${best.buyerName} at ₹${best.grossPricePerUnit}/${best.unit} gross, estimated net return **₹${best.netReturnPerUnit}/${best.unit}** (Total: ₹${best.totalEstimatedNetReturn.toLocaleString('en-IN')}).`
      );
    } else if (netReturnData.matchingBuyers.length > 0) {
      const names = netReturnData.matchingBuyers.slice(0, 3).map((b) => `${b.buyerName} (${b.buyerLocation})`).join(', ');
      lines.push(`- **Matching Registered Buyers:** ${names}.`);
    } else {
      lines.push(`- **Platform Listings:** You currently have ${userListings.length} listing(s). Launch a live auction to invite competing buyer bids.`);
    }

    lines.push(
      `\n*Tip: Check the Market Intelligence tab for 7-day trends and use the Net-Return Calculator to compare transport costs before accepting a bid.*`
    );

    res.json({
      success: true,
      data: {
        reply: lines.join('\n'),
        poweredBy: 'grounded-rule-assistant (set GEMINI_API_KEY in server/.env for LLM mode)',
        contextUsed: contextSummary,
      },
    });
  } catch (error) {
    next(error);
  }
};
