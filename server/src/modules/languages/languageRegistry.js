/**
 * Language Capability Registry – 22 Scheduled Indian Languages + English.
 * Tracks UI, STT, Translation, TTS, and tested status honestly.
 * Note: Rajasthani is NOT one of the 22 scheduled languages and is explicitly marked as a Hindi fallback.
 */

export const SCHEDULED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', scheduled: true, uiTranslation: true, speechRecognition: true, machineTranslation: true, textToSpeech: true, testedStatus: 'tested-browser-and-api' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', scheduled: true, uiTranslation: true, speechRecognition: true, machineTranslation: true, textToSpeech: true, testedStatus: 'tested-demo-glossary' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', scheduled: true, uiTranslation: true, speechRecognition: true, machineTranslation: true, textToSpeech: true, testedStatus: 'tested-demo-glossary' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'brx', name: 'Bodo', nativeName: 'बर’', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', scheduled: true, uiTranslation: false, speechRecognition: false, machineTranslation: false, textToSpeech: false, testedStatus: 'pending-bhashini-key' },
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
