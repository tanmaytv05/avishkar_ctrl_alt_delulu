/**
 * Reusable Language Switcher dropdown – consistent across public & authenticated pages.
 */
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function LanguageSwitcher({ onLanguageSelect, className = '' }) {
  const { i18n } = useTranslation();
  const { isAuthenticated, updateUser } = useAuth();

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
      value={i18n.language?.slice(0, 2) || 'en'}
      onChange={handleChange}
      className={`rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm ${className}`}
      aria-label="Interface language"
    >
      <option value="en">English</option>
      <option value="hi">हिन्दी (Hindi)</option>
      <option value="kn">ಕನ್ನಡ (Kannada)</option>
    </select>
  );
}
