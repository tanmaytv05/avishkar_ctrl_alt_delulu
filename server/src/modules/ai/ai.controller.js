/**
 * AI Controller – Conversational Agricultural Assistant, Buyer Recommendations, and Market Insights.
 */
import config from '../../config/env.js';
import CropListing from '../listings/listing.model.js';
import Auction from '../auctions/auction.model.js';
import MarketPrice from '../market-data/marketPrice.model.js';
import User from '../users/user.model.js';
import { MSP_REFERENCE, ensureSeedMarketPrices } from '../market-data/marketData.service.js';
import { translateTextService } from '../languages/bhashini.service.js';
import { calculateNetReturnRecommendations } from './netReturn.service.js';
import {
  AI_REPLY_TEMPLATES_22,
  CROP_NAMES_22,
  renderGroundedReplyInLanguage,
} from './ai.templates.js';

/** Extract crop keyword from user message across English and all 22 Indian languages */
const detectCropFromMessage = (text) => {
  const crops = ['Maize', 'Rice', 'Wheat', 'Tomato', 'Onion', 'Cotton', 'Sugarcane', 'Potato', 'Pulses'];
  const lower = text.toLowerCase();
  const enMatch = crops.find((c) => lower.includes(c.toLowerCase()));
  if (enMatch) return enMatch;
  for (const langMap of Object.values(CROP_NAMES_22)) {
    for (const [enCrop, localCrop] of Object.entries(langMap)) {
      if (localCrop && text.includes(localCrop)) return enCrop;
    }
  }
  return null;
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

/** Translate an AI reply into the user's selected language when non-English */
const localizeReply = async (replyText, targetLang) => {
  if (!targetLang || targetLang === 'en') {
    return { reply: replyText, translationMode: 'none' };
  }
  try {
    const result = await translateTextService({
      text: replyText,
      sourceLang: 'en',
      targetLang,
    });
    return {
      reply: result?.translatedText || replyText,
      translationMode: result?.translationMode || 'fallback',
    };
  } catch (err) {
    console.warn('AI reply translation fallback triggered:', err.message);
    return { reply: replyText, translationMode: 'fallback-error' };
  }
};

/** POST /api/ai/chat – Grounded AI Agricultural Assistant */
export const chatWithAssistant = async (req, res, next) => {
  try {
    const { message, listingId, targetLanguage } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    let resolvedLang = (targetLanguage || '').trim().toLowerCase().split('-')[0];
    if (!resolvedLang && req.user?.id) {
      const currentUser = await User.findById(req.user.id).select('preferredLanguage');
      resolvedLang = (currentUser?.preferredLanguage || 'en').toLowerCase().split('-')[0];
    }
    if (!resolvedLang) resolvedLang = 'en';

    await ensureSeedMarketPrices();

    // Gather real backend context (translate non-English message for crop keyword detection if needed)
    let messageForDetection = message;
    let detectedCrop = detectCropFromMessage(messageForDetection);
    if (!detectedCrop && resolvedLang !== 'en') {
      try {
        const translatedInput = await translateTextService({
          text: message,
          sourceLang: resolvedLang,
          targetLang: 'en',
        });
        if (translatedInput?.translatedText) {
          messageForDetection = translatedInput.translatedText;
          detectedCrop = detectCropFromMessage(messageForDetection);
        }
      } catch {
        // Ignore crop-detection translation errors and fall back to default
      }
    }
    detectedCrop = detectedCrop || 'Maize';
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
5. Respond in the user's requested language code: "${resolvedLang}" (e.g., kn=Kannada, hi=Hindi, ta=Tamil, te=Telugu, mr=Marathi, bn=Bengali, gu=Gujarati, ml=Malayalam, pa=Punjabi, or=Odia, as=Assamese, ur=Urdu, etc.). If "${resolvedLang}" is not "en", write the entire reply in that Indian language's native script.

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
          const rawReply =
            geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
            'Unable to generate response.';
          return res.json({
            success: true,
            data: {
              reply: rawReply,
              replyLanguage: resolvedLang,
              translationMode: resolvedLang === 'en' ? 'none' : 'gemini-native',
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

    const rawReply = lines.join('\n');
    const templateKey = resolvedLang === 'raj' ? 'hi' : resolvedLang;
    let reply = rawReply;
    let translationMode = 'none';

    if (resolvedLang !== 'en') {
      if (AI_REPLY_TEMPLATES_22[templateKey]) {
        reply = renderGroundedReplyInLanguage({
          lang: resolvedLang,
          userName: req.user.name,
          detectedCrop,
          msp: mspInfo
            ? {
                mspPrice: mspInfo.mspPrice,
                unit: 'quintal',
                season: mspInfo.season,
                procurementAgency: mspInfo.agency,
              }
            : null,
          topMandi: mandiPrices[0]
            ? {
                dataSourceLabel: mandiPrices[0].source,
                mandiName: mandiPrices[0].market,
                state: mandiPrices[0].state,
                modalPrice: mandiPrices[0].modalPrice,
                minPrice: mandiPrices[0].minPrice,
                maxPrice: mandiPrices[0].maxPrice,
              }
            : null,
          netRecs: {
            buyerRecommendations: (netReturnData.matchingBuyers || []).map((b) => ({
              buyerName: b.buyerName,
              city: b.buyerLocation,
              state: '',
            })),
          },
          userListingsCount: userListings.length,
        });
        translationMode = 'grounded-multilingual-template';
      } else {
        const localized = await localizeReply(rawReply, resolvedLang);
        reply = localized.reply;
        translationMode = localized.translationMode;
      }
    }

    res.json({
      success: true,
      data: {
        reply,
        replyLanguage: resolvedLang,
        translationMode,
        poweredBy: 'grounded-rule-assistant (set GEMINI_API_KEY in server/.env for LLM mode)',
        contextUsed: contextSummary,
      },
    });
  } catch (error) {
    next(error);
  }
};
