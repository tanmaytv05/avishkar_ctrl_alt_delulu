/**
 * Language controller & routes – language list, capability registry, translation, and voice intent.
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { SCHEDULED_LANGUAGES, DIALECT_FALLBACKS } from './languageRegistry.js';
import {
  translateTextService,
  textToSpeechService,
  extractListingIntent,
} from './bhashini.service.js';

const router = Router();

/** GET /api/languages */
router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      languages: SCHEDULED_LANGUAGES,
      dialectFallbacks: DIALECT_FALLBACKS,
    },
  });
});

/** GET /api/languages/capabilities */
router.get('/capabilities', (_req, res) => {
  const testedCount = SCHEDULED_LANGUAGES.filter((l) =>
    l.testedStatus.startsWith('tested')
  ).length;

  res.json({
    success: true,
    data: {
      totalScheduledLanguages: 22,
      englishIncluded: true,
      testedCount,
      languages: SCHEDULED_LANGUAGES,
      dialectFallbacks: DIALECT_FALLBACKS,
      note: 'Only tested languages are marked as tested. Others require BHASHINI API credentials.',
    },
  });
});

/** POST /api/languages/translate */
router.post('/translate', authenticate, async (req, res, next) => {
  try {
    const { text, sourceLang, targetLang } = req.body;
    const result = await translateTextService({ text, sourceLang, targetLang });
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

/** POST /api/languages/tts – Generate speech audio via Sarvam AI */
router.post('/tts', authenticate, async (req, res, next) => {
  try {
    const { text, languageCode } = req.body;
    const result = await textToSpeechService({ text, languageCode });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

/** POST /api/languages/voice-extract – Extract listing fields from voice transcript */
router.post('/voice-extract', authenticate, (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ success: false, message: 'Transcript text is required' });
  }
  const extracted = extractListingIntent(text);
  res.json({
    success: true,
    data: extracted,
  });
});

export default router;
