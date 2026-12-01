/**
 * Registration page.
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import toast from 'react-hot-toast';

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh',
  'Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand',
  'Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur',
  'Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura',
  'Uttar Pradesh','Uttarakhand','West Bengal',
];

const LANGUAGES = [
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
];

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') || 'farmer';

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    password: '',
    role: defaultRole,
    state: '',
    district: '',
    village: '',
    preferredLanguage: i18n.language?.slice(0, 2) || 'en',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === 'preferredLanguage' && ['en', 'hi', 'kn'].includes(value)) {
      i18n.changeLanguage(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await register(form);
      toast.success(res.message || 'Registration successful!');
      if (res.data?.otpPreview) {
        toast(`Verification OTP: ${res.data.otpPreview}`, { icon: '🔑', duration: 10000 });
      }
      navigate('/verify-otp', {
        state: {
          mobile: form.mobile,
          otpPreview: res.data?.otpPreview || '',
          deliveryMode: res.data?.deliveryMode || 'sms',
        },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 to-green-50 px-4 py-8">
      {/* Consistent Top-Right Language Switcher */}
      <div className="fixed top-4 right-4 z-20">
        <LanguageSwitcher
          onLanguageSelect={(lang) => setForm((prev) => ({ ...prev, preferredLanguage: lang }))}
        />
      </div>

      <div className="w-full max-w-lg card">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary-700">🌾 {t('auth.registerTitle')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('auth.registerSubtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {/* Role */}
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('auth.iAmA')}</label>
            <select name="role" value={form.role} onChange={handleChange} className="input-field mt-1">
              <option value="farmer">{t('roles.farmer')}</option>
              <option value="buyer">{t('roles.buyer')}</option>
              <option value="company">{t('roles.company')}</option>
              <option value="fpo">{t('roles.fpo')}</option>
              <option value="transporter">{t('roles.transporter')}</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.fullName')}</label>
              <input name="name" value={form.name} onChange={handleChange} required className="input-field mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.mobile')}</label>
              <input
                type="tel" name="mobile" value={form.mobile} onChange={handleChange}
                maxLength={10} required placeholder={t('auth.mobilePlaceholder')} className="input-field mt-1"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{t('auth.passwordOptional')}</label>
            <input type="password" name="password" value={form.password} onChange={handleChange} className="input-field mt-1" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.state')}</label>
              <select name="state" value={form.state} onChange={handleChange} className="input-field mt-1">
                <option value="">{t('auth.state')}</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{t(`states.${s}`, s)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.district')}</label>
              <input name="district" value={form.district} onChange={handleChange} className="input-field mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.village')}</label>
              <input name="village" value={form.village} onChange={handleChange} className="input-field mt-1" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{t('auth.preferredLanguage')}</label>
            <select name="preferredLanguage" value={form.preferredLanguage} onChange={handleChange} className="input-field mt-1">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? t('auth.registering') : t('auth.registerBtn')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
