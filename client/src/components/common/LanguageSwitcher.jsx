/**
 * Reusable Language Switcher dropdown – all 22 constitutionally scheduled Indian languages + English.
 */
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

export const ALL_LANGUAGES = [
  { code: 'en', label: 'English', uiStatus: 'full' },
  { code: 'hi', label: 'हिन्दी (Hindi)', uiStatus: 'full' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)', uiStatus: 'full' },
  { code: 'ta', label: 'தமிழ் (Tamil)', uiStatus: 'partial' },
  { code: 'te', label: 'తెలుగు (Telugu)', uiStatus: 'partial' },
  { code: 'mr', label: 'मराठी (Marathi)', uiStatus: 'partial' },
  { code: 'bn', label: 'বাংলা (Bengali)', uiStatus: 'partial' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)', uiStatus: 'partial' },
  { code: 'ml', label: 'മലയാളം (Malayalam)', uiStatus: 'partial' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)', uiStatus: 'partial' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)', uiStatus: 'partial' },
  { code: 'as', label: 'অসমীয়া (Assamese)', uiStatus: 'fallback' },
  { code: 'ur', label: 'اردو (Urdu)', uiStatus: 'fallback' },
  { code: 'brx', label: 'बर’ (Bodo)', uiStatus: 'fallback' },
  { code: 'doi', label: 'डोगरी (Dogri)', uiStatus: 'fallback' },
  { code: 'ks', label: 'कॉशुर (Kashmiri)', uiStatus: 'fallback' },
  { code: 'kok', label: 'कोंकणी (Konkani)', uiStatus: 'fallback' },
  { code: 'mai', label: 'मैथिली (Maithili)', uiStatus: 'fallback' },
  { code: 'mni', label: 'মৈতৈলোন্ (Manipuri)', uiStatus: 'fallback' },
  { code: 'ne', label: 'नेपाली (Nepali)', uiStatus: 'fallback' },
  { code: 'sa', label: 'संस्कृतम् (Sanskrit)', uiStatus: 'fallback' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)', uiStatus: 'fallback' },
  { code: 'sd', label: 'سنڌي (Sindhi)', uiStatus: 'fallback' },
];

export default function LanguageSwitcher({ onLanguageSelect, className = '' }) {
  const { i18n } = useTranslation();
  const { isAuthenticated, updateUser } = useAuth();

  const currentCode = ALL_LANGUAGES.some((l) => l.code === i18n.language)
    ? i18n.language
    : i18n.language?.split('-')[0] || 'en';

  const handleChange = async (e) => {
    const newLang = e.target.value;
    const meta = ALL_LANGUAGES.find((l) => l.code === newLang);

    await i18n.changeLanguage(newLang);
    if (meta?.uiStatus === 'fallback') {
      toast(`${meta.label}: Using English UI fallback until BHASHINI/native pack is loaded.`, {
        icon: '🌐',
        duration: 4000,
      });
    }

    if (onLanguageSelect) {
      onLanguageSelect(newLang);
    }
    if (isAuthenticated) {
      updateUser({ preferredLanguage: newLang });
      try {
        await api.patch('/auth/language-preference', { preferredLanguage: newLang });
      } catch {
        // Non-blocking
      }
    }
  };

  return (
    <select
      value={currentCode}
      onChange={handleChange}
      className={`rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm ${className}`}
      aria-label="Interface language"
    >
      {ALL_LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
}
