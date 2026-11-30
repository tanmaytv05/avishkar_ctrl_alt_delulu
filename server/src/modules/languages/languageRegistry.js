/**
 * Language Capability Registry – 22 Scheduled Indian Languages + English.
 * Tracks UI, STT, Translation, TTS, and tested status honestly.
 * Note: Rajasthani is NOT one of the 22 scheduled languages and is explicitly marked as a Hindi fallback.
 */

export const SCHEDULED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', scheduled: true, uiTranslation: true, speechRecognition: true, machineTranslation: true, textToSpeech: true, testedStatus: 'tested-browser-and-sarvam' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', scheduled: true, uiTranslation: true, speechRecognition: true, machineTranslation: true, textToSpeech: true, testedStatus: 'tested-sarvam-ai-live' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', scheduled: true, uiTranslation: true, speechRecognition: true, machineTranslation: true, textToSpeech: true, testedStatus: 'tested-sarvam-ai-live' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: true, testedStatus: 'sarvam-ai-configured' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'brx', name: 'Bodo', nativeName: 'बर’', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', scheduled: true, uiTranslation: true, speechRecognition: false, machineTranslation: true, textToSpeech: false, testedStatus: 'sarvam-generated-unverified' },
];

export const DIALECT_FALLBACKS = [
  {
    code: 'raj',
    name: 'Rajasthani',
    scheduled: false,
    fallbackLanguage: 'hi',
    note: 'Rajasthani is not one of the 22 constitutionally scheduled languages. Explicitly uses Hindi (hi) fallback.',
  },
];
