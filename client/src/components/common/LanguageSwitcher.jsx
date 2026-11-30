/**
 * Reusable Language Switcher dropdown – all 22 constitutionally scheduled Indian languages + English.
 */
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export const ALL_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as', label: 'অসমীয়া (Assamese)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'brx', label: 'बर’ (Bodo)' },
  { code: 'doi', label: 'डोगरी (Dogri)' },
  { code: 'ks', label: 'कॉशुर (Kashmiri)' },
  { code: 'kok', label: 'कोंकणी (Konkani)' },
  { code: 'mai', label: 'मैथिली (Maithili)' },
  { code: 'mni', label: 'মৈতৈলোন্ (Manipuri)' },
  { code: 'ne', label: 'नेपाली (Nepali)' },
  { code: 'sa', label: 'संस्कृतम् (Sanskrit)' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)' },
  { code: 'sd', label: 'سنڌي (Sindhi)' },
];

export default function LanguageSwitcher({ onLanguageSelect, className = '' }) {
  const { i18n } = useTranslation();
  const { isAuthenticated, updateUser } = useAuth();

  const currentCode = ALL_LANGUAGES.some((l) => l.code === i18n.language)
    ? i18n.language
    : i18n.language?.split('-')[0] || 'en';

  const handleChange = async (e) => {
    const newLang = e.target.value;
    await i18n.changeLanguage(newLang);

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
