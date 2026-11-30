/**
 * Profile page – view and edit role-specific profile, language preferences, and completion status.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiAlertCircle, FiSave, FiUser } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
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

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completion, setCompletion] = useState(user?.profileCompletion || 0);

  const [form, setForm] = useState({
    name: user?.name || '',
    state: user?.state || '',
    district: user?.district || '',
    village: user?.village || '',
    preferredLanguage: user?.preferredLanguage || 'en',
    voiceEnabled: true,
    autoTranslate: true,
    easyMode: false,
    audioPlaybackEnabled: true,
    // Farmer fields
    farmSizeAcres: '',
    farmingType: 'conventional',
    irrigationType: 'rainfed',
    soilType: '',
    primaryCropsText: '',
    fpoMember: false,
    fpoName: '',
    // Buyer fields
    businessName: '',
    buyerType: 'wholesaler',
    preferredCropsText: '',
    operatingStatesText: '',
    averageMonthlyVolumeQuintals: '',
    bio: '',
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        if (user?.role === 'farmer') {
          const res = await api.get('/farmers/profile');
          const { user: u, profile: p, completionPercentage } = res.data.data;
          setCompletion(completionPercentage);
          setForm((prev) => ({
            ...prev,
            name: u.name || '',
            state: u.state || '',
            district: u.district || '',
            village: u.village || '',
            preferredLanguage: u.preferredLanguage || 'en',
            voiceEnabled: u.languageSettings?.voiceEnabled ?? true,
            autoTranslate: u.languageSettings?.autoTranslate ?? true,
            easyMode: u.languageSettings?.easyMode ?? false,
            audioPlaybackEnabled: u.languageSettings?.audioPlaybackEnabled ?? true,
            farmSizeAcres: p?.farmSizeAcres ?? '',
            farmingType: p?.farmingType || 'conventional',
            irrigationType: p?.irrigationType || 'rainfed',
            soilType: p?.soilType || '',
            primaryCropsText: (p?.primaryCrops || []).join(', '),
            fpoMember: p?.fpoMember || false,
            fpoName: p?.fpoName || '',
            bio: p?.bio || '',
          }));
        } else if (user?.role === 'buyer') {
          const res = await api.get('/buyers/profile');
          const { user: u, profile: p, completionPercentage } = res.data.data;
          setCompletion(completionPercentage);
          setForm((prev) => ({
            ...prev,
            name: u.name || '',
            state: u.state || '',
            district: u.district || '',
            preferredLanguage: u.preferredLanguage || 'en',
            voiceEnabled: u.languageSettings?.voiceEnabled ?? true,
            autoTranslate: u.languageSettings?.autoTranslate ?? true,
            easyMode: u.languageSettings?.easyMode ?? false,
            audioPlaybackEnabled: u.languageSettings?.audioPlaybackEnabled ?? true,
            businessName: p?.businessName || '',
            buyerType: p?.buyerType || 'wholesaler',
            preferredCropsText: (p?.preferredCrops || []).join(', '),
            operatingStatesText: (p?.operatingStates || []).join(', '),
            averageMonthlyVolumeQuintals: p?.averageMonthlyVolumeQuintals ?? '',
            bio: p?.bio || '',
          }));
        } else {
          const res = await api.get('/auth/me');
          const u = res.data.data.user;
          setCompletion(u.profileCompletion || 50);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user?.role]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const languageSettings = {
        voiceEnabled: form.voiceEnabled,
        autoTranslate: form.autoTranslate,
        easyMode: form.easyMode,
        audioPlaybackEnabled: form.audioPlaybackEnabled,
      };

      if (user?.role === 'farmer') {
        const primaryCrops = form.primaryCropsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const res = await api.put('/farmers/profile', {
          name: form.name,
          state: form.state,
          district: form.district,
          village: form.village,
          preferredLanguage: form.preferredLanguage,
          languageSettings,
          farmSizeAcres: Number(form.farmSizeAcres) || 0,
          farmingType: form.farmingType,
          irrigationType: form.irrigationType,
          soilType: form.soilType,
          primaryCrops,
          fpoMember: form.fpoMember,
          fpoName: form.fpoName,
          bio: form.bio,
        });
        setCompletion(res.data.data.completionPercentage);
        updateUser(res.data.data.user);
      } else if (user?.role === 'buyer') {
        const preferredCrops = form.preferredCropsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const operatingStates = form.operatingStatesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const res = await api.put('/buyers/profile', {
          name: form.name,
          state: form.state,
          district: form.district,
          preferredLanguage: form.preferredLanguage,
          languageSettings,
          businessName: form.businessName,
          buyerType: form.buyerType,
          preferredCrops,
          operatingStates,
          averageMonthlyVolumeQuintals: Number(form.averageMonthlyVolumeQuintals) || 0,
          bio: form.bio,
        });
        setCompletion(res.data.data.completionPercentage);
        updateUser(res.data.data.user);
      } else {
        const res = await api.patch('/auth/language-preference', {
          preferredLanguage: form.preferredLanguage,
          ...languageSettings,
        });
        updateUser(res.data.data);
      }

      toast.success('Profile saved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-gray-500">Loading profile…</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header & Completion Bar */}
      <div className="card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-700">
              <FiUser size={26} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{user?.name}</h1>
              <p className="text-sm text-gray-500">
                +91 {user?.mobile} · <span className="capitalize">{user?.role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.isVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                <FiCheckCircle /> Verified Account
              </span>
            ) : (
              <Link
                to="/verify-otp"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
              >
                <FiAlertCircle /> Verify Mobile (OTP)
              </Link>
            )}
          </div>
        </div>

        {/* Profile Completion Indicator */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-gray-700">{t('profile.completion')}</span>
            <span className="font-bold text-primary-700">{completion}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-primary-600 transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic & Location Info */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Personal & Location Details</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name</label>
              <input name="name" value={form.name} onChange={handleChange} required className="input-field mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">State</label>
              <select name="state" value={form.state} onChange={handleChange} className="input-field mt-1">
                <option value="">{t('auth.state')}</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{t(`states.${s}`, s)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">District</label>
              <input name="district" value={form.district} onChange={handleChange} className="input-field mt-1" />
            </div>
            {user?.role === 'farmer' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Village</label>
                <input name="village" value={form.village} onChange={handleChange} className="input-field mt-1" />
              </div>
            )}
          </div>
        </div>

        {/* Farmer-specific details */}
        {user?.role === 'farmer' && (
          <div className="card space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Farming Information</h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Farm Size (Acres)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  name="farmSizeAcres"
                  value={form.farmSizeAcres}
                  onChange={handleChange}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Farming Type</label>
                <select name="farmingType" value={form.farmingType} onChange={handleChange} className="input-field mt-1">
                  <option value="conventional">{t('farmingTypes.conventional')}</option>
                  <option value="organic">{t('farmingTypes.organic')}</option>
                  <option value="natural">{t('farmingTypes.natural')}</option>
                  <option value="mixed">{t('farmingTypes.mixed')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Irrigation Type</label>
                <select name="irrigationType" value={form.irrigationType} onChange={handleChange} className="input-field mt-1">
                  <option value="rainfed">{t('irrigationTypes.rainfed')}</option>
                  <option value="canal">{t('irrigationTypes.canal')}</option>
                  <option value="borewell">{t('irrigationTypes.borewell')}</option>
                  <option value="drip">{t('irrigationTypes.drip')}</option>
                  <option value="sprinkler">{t('irrigationTypes.sprinkler')}</option>
                  <option value="mixed">{t('irrigationTypes.mixed')}</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Primary Crops (comma-separated)
                </label>
                <input
                  name="primaryCropsText"
                  value={form.primaryCropsText}
                  onChange={handleChange}
                  placeholder="e.g. Maize, Rice, Tomato"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Soil Type</label>
                <input
                  name="soilType"
                  value={form.soilType}
                  onChange={handleChange}
                  placeholder="e.g. Red Loam, Black Cotton"
                  className="input-field mt-1"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="fpoMember"
                name="fpoMember"
                checked={form.fpoMember}
                onChange={handleChange}
                className="h-4 w-4 rounded border-gray-300 text-primary-600"
              />
              <label htmlFor="fpoMember" className="text-sm font-medium text-gray-700">
                I am a member of an FPO (Farmer Producer Organization)
              </label>
            </div>

            {form.fpoMember && (
              <div>
                <label className="block text-sm font-medium text-gray-700">FPO Name</label>
                <input name="fpoName" value={form.fpoName} onChange={handleChange} className="input-field mt-1" />
              </div>
            )}
          </div>
        )}

        {/* Buyer-specific details */}
        {user?.role === 'buyer' && (
          <div className="card space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Business & Procurement Details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Business Name</label>
                <input
                  name="businessName"
                  value={form.businessName}
                  onChange={handleChange}
                  placeholder="e.g. Sharma Agro Traders"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Buyer Type</label>
                <select name="buyerType" value={form.buyerType} onChange={handleChange} className="input-field mt-1">
                  <option value="wholesaler">{t('buyerTypes.wholesaler')}</option>
                  <option value="retailer">{t('buyerTypes.retailer')}</option>
                  <option value="processor">{t('buyerTypes.processor')}</option>
                  <option value="exporter">{t('buyerTypes.exporter')}</option>
                  <option value="fpo">{t('buyerTypes.fpo')}</option>
                  <option value="consumer">{t('buyerTypes.consumer')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Preferred Crops (comma-separated)
                </label>
                <input
                  name="preferredCropsText"
                  value={form.preferredCropsText}
                  onChange={handleChange}
                  placeholder="e.g. Maize, Wheat, Onion"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Operating States (comma-separated)
                </label>
                <input
                  name="operatingStatesText"
                  value={form.operatingStatesText}
                  onChange={handleChange}
                  placeholder="e.g. Karnataka, Rajasthan"
                  className="input-field mt-1"
                />
              </div>
            </div>
          </div>
        )}

        {/* Language & Accessibility Settings */}
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Language & Voice Accessibility</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700">Preferred Language</label>
            <select
              name="preferredLanguage"
              value={form.preferredLanguage}
              onChange={handleChange}
              className="input-field mt-1 max-w-sm"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { name: 'voiceEnabled', label: 'Enable Voice Commands' },
              { name: 'autoTranslate', label: 'Auto-Translate Messages' },
              { name: 'easyMode', label: 'Farmer Easy Mode (Large Buttons)' },
              { name: 'audioPlaybackEnabled', label: 'Enable Audio Playback' },
            ].map((toggle) => (
              <label key={toggle.name} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 cursor-pointer hover:bg-gray-50">
                <input
                  type="checkbox"
                  name={toggle.name}
                  checked={form[toggle.name]}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300 text-primary-600"
                />
                <span className="text-sm font-medium text-gray-700">{toggle.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <FiSave />
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
