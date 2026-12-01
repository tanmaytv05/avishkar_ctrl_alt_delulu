/**
 * Translation, Text-to-Speech & Voice Intent Service.
 * Uses Sarvam AI (https://api.sarvam.ai) when SARVAM_API_KEY is configured;
 * falls back to a clearly labelled agricultural glossary when unavailable.
 */
import config from '../../config/env.js';

/** Map short language codes to Sarvam AI BCP-47 codes */
const SARVAM_LANG_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
  or: 'or-IN',
  as: 'as-IN',
  brx: 'brx-IN',
  doi: 'doi-IN',
  kok: 'kok-IN',
  ks: 'ks-IN',
  mai: 'mai-IN',
  mni: 'mni-IN',
  ne: 'ne-IN',
  sa: 'sa-IN',
  sat: 'sat-IN',
  sd: 'sd-IN',
  ur: 'ur-IN',
  raj: 'hi-IN', // Explicit Hindi fallback for Rajasthani
};

/** Agricultural domain vocabulary preserving crop names, units, and trading terms */
const AGRI_PHRASE_MAP = [
  {
    kn: 'ನನ್ನ ಹತ್ತಿರ 100 ಕ್ವಿಂಟಾಲ್ ಮೆಕ್ಕೆಜೋಳ ಇದೆ. ಮಾರಾಟಕ್ಕೆ ಹಾಕಬೇಕು.',
    hi: 'मेरे पास 100 क्विंटल मक्का है। मुझे इसे बेचना है।',
    en: 'I have 100 quintals of maize. I want to list it for sale.',
  },
  {
    kn: 'ನಾನು ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ ₹2,500 ನಿರೀಕ್ಷಿಸುತ್ತಿದ್ದೇನೆ.',
    hi: 'मैं प्रति क्विंटल ₹2,500 की उम्मीद कर रहा हूँ।',
    en: 'I am expecting ₹2,500 per quintal.',
  },
  {
    kn: 'ನಿಮ್ಮ ಕೊನೆಯ ಬೆಲೆ ಏನು?',
    hi: 'आपका अंतिम भाव क्या है?',
    en: 'What is your final price?',
  },
  {
    kn: 'ಗುಣಮಟ್ಟ ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ, ತೇವಾಂಶ 12% ಇದೆ.',
    hi: 'गुणवत्ता बहुत अच्छी है, नमी 12% है।',
    en: 'Quality is very good, moisture is 12%.',
  },
];

const WORD_GLOSSARY = {
  'ಮೆಕ್ಕೆಜೋಳ': { en: 'Maize', hi: 'मक्का' },
  'ಭತ್ತ': { en: 'Rice', hi: 'धान' },
  'ಗೋಧಿ': { en: 'Wheat', hi: 'गेहूँ' },
  'ಟೊಮೆಟೊ': { en: 'Tomato', hi: 'टमाटर' },
  'ಈರುಳ್ಳಿ': { en: 'Onion', hi: 'प्याज' },
  'ಕ್ವಿಂಟಾಲ್': { en: 'quintal', hi: 'क्विंटल' },
  'ಮಾರಾಟ': { en: 'sale', hi: 'बिक्री' },
  'ಬೆಲೆ': { en: 'price', hi: 'भाव' },
  'मक्का': { en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ' },
  'धान': { en: 'Rice', kn: 'ಭತ್ತ' },
  'गेहूँ': { en: 'Wheat', kn: 'ಗೋಧಿ' },
  'टमाटर': { en: 'Tomato', kn: 'ಟೊಮೆಟೊ' },
  'प्याज': { en: 'Onion', kn: 'ಈರುಳ್ಳಿ' },
  'क्विंटल': { en: 'quintal', kn: 'ಕ್ವಿಂಟಾಲ್' },
  'भाव': { en: 'price', kn: 'ಬೆಲೆ' },
  'maize': { hi: 'मक्का', kn: 'ಮೆಕ್ಕೆಜೋಳ' },
  'rice': { hi: 'धान', kn: 'ಭತ್ತ' },
  'wheat': { hi: 'गेहूँ', kn: 'ಗೋಧಿ' },
  'tomato': { hi: 'टमाटर', kn: 'ಟೊಮೆಟೊ' },
  'onion': { hi: 'प्याज', kn: 'ಈರುಳ್ಳಿ' },
  'quintal': { hi: 'क्विंटल', kn: 'ಕ್ವಿಂಟಾಲ್' },
};

/**
 * Translate text between Indian languages using Sarvam AI,
 * with a clearly labelled agricultural glossary fallback.
 */
export const translateTextService = async ({ text, sourceLang = 'kn', targetLang = 'hi' }) => {
  if (!text || !text.trim()) {
    return { translatedText: '', translationMode: 'empty' };
  }

  const resolvedSource = sourceLang === 'raj' ? 'hi' : sourceLang;
  const resolvedTarget = targetLang === 'raj' ? 'hi' : targetLang;

  if (resolvedSource === resolvedTarget) {
    return {
      translatedText: text,
      translationMode: 'same-language-passthrough',
    };
  }

  // 1. Call Sarvam AI Translate API if SARVAM_API_KEY is configured
  if (config.SARVAM_API_KEY) {
    try {
      const srcCode = SARVAM_LANG_MAP[resolvedSource] || 'auto';
      const tgtCode = SARVAM_LANG_MAP[resolvedTarget] || 'hi-IN';

      const resp = await fetch('https://api.sarvam.ai/translate', {
        method: 'POST',
        headers: {
          'api-subscription-key': config.SARVAM_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: text.trim(),
          source_language_code: srcCode,
          target_language_code: tgtCode,
          model: 'sarvam-translate:v1',
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data?.translated_text) {
          return {
            translatedText: data.translated_text,
            translationMode: 'sarvam-ai-live',
          };
        }
      } else {
        const errBody = await resp.text();
        console.warn('Sarvam AI translate non-OK:', resp.status, errBody);
      }
    } catch (err) {
      console.warn('Sarvam AI translate fallback triggered:', err.message);
    }
  }

  // 2. Fallback: Exact demo phrase match
  const exact = AGRI_PHRASE_MAP.find((p) => p[resolvedSource]?.trim() === text.trim());
  if (exact && exact[resolvedTarget]) {
    return {
      translatedText: exact[resolvedTarget],
      translationMode: 'demo-agri-glossary-fallback',
    };
  }

  // 3. Fallback: Word-level agricultural glossary substitution (with word boundaries for Latin words)
  let result = text;
  for (const [term, translations] of Object.entries(WORD_GLOSSARY)) {
    if (translations[resolvedTarget]) {
      const isAscii = /^[a-zA-Z0-9]+$/.test(term);
      const pattern = isAscii ? `\\b${term}\\b` : term;
      const regex = new RegExp(pattern, 'gi');
      result = result.replace(regex, translations[resolvedTarget]);
    }
  }

  const label = `[${resolvedSource.toUpperCase()}→${resolvedTarget.toUpperCase()} Demo]`;
  return {
    translatedText: result === text ? `${label} ${text}` : result,
    translationMode: 'demo-agri-glossary-fallback',
  };
};

/**
 * Generate speech audio (base64 WAV) via Sarvam AI Bulbul TTS.
 */
export const textToSpeechService = async ({ text, languageCode = 'hi' }) => {
  if (!config.SARVAM_API_KEY || !text?.trim()) {
    return { audioBase64: null, ttsMode: 'browser-fallback' };
  }

  try {
    const langCode = SARVAM_LANG_MAP[languageCode] || 'hi-IN';
    const resp = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: {
        'api-subscription-key': config.SARVAM_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: text.trim().slice(0, 2400),
        language_code: langCode,
        speaker: 'shubh',
        model: 'bulbul:v3',
      }),
    });

    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data?.audios) && data.audios[0]) {
        return { audioBase64: data.audios[0], ttsMode: 'sarvam-bulbul-v3' };
      }
    } else {
      const errBody = await resp.text();
      console.warn('Sarvam AI TTS non-OK:', resp.status, errBody);
    }
  } catch (err) {
    console.warn('Sarvam AI TTS fallback triggered:', err.message);
  }

  return { audioBase64: null, ttsMode: 'browser-fallback' };
};

/**
 * Extract structured crop listing intent from voice/text input (Easy Mode).
 */
export const extractListingIntent = (text) => {
  const lower = (text || '').toLowerCase();

  let crop = null;
  if (lower.includes('maize') || text.includes('ಮೆಕ್ಕೆಜೋಳ') || text.includes('मक्का')) crop = 'Maize';
  else if (lower.includes('rice') || text.includes('ಭತ್ತ') || text.includes('धान') || text.includes('चावल')) crop = 'Rice';
  else if (lower.includes('wheat') || text.includes('ಗೋಧಿ') || text.includes('गेहूँ')) crop = 'Wheat';
  else if (lower.includes('tomato') || text.includes('ಟೊಮೆಟೊ') || text.includes('टमाटर')) crop = 'Tomato';
  else if (lower.includes('onion') || text.includes('ಈರುಳ್ಳಿ') || text.includes('प्याज')) crop = 'Onion';
  else if (lower.includes('cotton') || text.includes('ಹತ್ತಿ') || text.includes('कपास')) crop = 'Cotton';

  const qtyMatch = text.match(/(\d+(?:\.\d+)?)/);
  const quantity = qtyMatch ? Number(qtyMatch[1]) : null;

  let unit = 'quintal';
  if (lower.includes('kg') || lower.includes('kilo') || text.includes('ಕೆಜಿ') || text.includes('किलो')) {
    unit = 'kg';
  } else if (lower.includes('ton') || text.includes('ಟನ್') || text.includes('टन')) {
    unit = 'ton';
  }

  const intent = crop || quantity ? 'create_listing' : 'unknown';

  return {
    crop: crop || 'Maize',
    quantity: quantity || 0,
    unit,
    intent,
    requiresConfirmation: true,
    rawText: text,
  };
};
