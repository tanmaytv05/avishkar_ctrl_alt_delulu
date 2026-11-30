/**
 * Create Listing page – allows farmers/FPOs to publish a crop lot.
 */
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const CROP_CATEGORIES = [
  'Rice', 'Wheat', 'Maize', 'Tomato', 'Onion', 'Cotton',
  'Sugarcane', 'Potato', 'Pulses', 'Fruits', 'Vegetables', 'Other',
];

export default function CreateListingPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    category: 'Maize',
    cropName: 'Maize',
    variety: '',
    quantity: '',
    unit: 'quintal',
    expectedPrice: '',
    minimumAcceptablePrice: '',
    qualityGrade: 'Standard',
    declaredMoisturePercent: '',
    harvestDate: '',
    state: user?.state || '',
    district: user?.district || '',
    village: user?.village || '',
    pickupInstructions: '',
    storageConditions: '',
    imageUrl: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'category' && (!prev.cropName || CROP_CATEGORIES.includes(prev.cropName))) {
        updated.cropName = value;
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Number(form.minimumAcceptablePrice) > Number(form.expectedPrice)) {
      toast.error('Minimum acceptable price cannot exceed expected price');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        cropName: form.cropName,
        category: form.category,
        variety: form.variety,
        quantity: Number(form.quantity),
        unit: form.unit,
        expectedPrice: Number(form.expectedPrice),
        minimumAcceptablePrice: Number(form.minimumAcceptablePrice),
        qualityGrade: form.qualityGrade,
        declaredMoisturePercent: form.declaredMoisturePercent ? Number(form.declaredMoisturePercent) : undefined,
        harvestDate: form.harvestDate || undefined,
        location: {
          state: form.state,
          district: form.district,
          village: form.village,
          pickupInstructions: form.pickupInstructions,
        },
        images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
        storageConditions: form.storageConditions,
      };

      const res = await api.post('/listings', payload);
      toast.success('Crop listing published!');
      navigate(`/dashboard/listings/${res.data.data.listing._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/dashboard/marketplace" className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:underline">
            <FiArrowLeft /> Back to Marketplace
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('createListing.title')}</h1>
          <p className="text-sm text-gray-500">{t('createListing.subtitle')}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* Crop Info */}
        <div>
          <h2 className="text-base font-semibold text-gray-900">1. Crop Details</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">Crop Category</label>
              <select name="category" value={form.category} onChange={handleChange} className="input-field mt-1">
                {CROP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{t(`crops.${c}`, c)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Crop Name</label>
              <input name="cropName" value={form.cropName} onChange={handleChange} required className="input-field mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Variety (optional)</label>
              <input name="variety" value={form.variety} onChange={handleChange} placeholder="e.g. Yellow Hybrid" className="input-field mt-1" />
            </div>
          </div>
        </div>

        {/* Quantity & Pricing */}
        <div>
          <h2 className="text-base font-semibold text-gray-900">2. Quantity & Pricing</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Quantity</label>
              <input
                type="number" step="0.1" min="0.1" name="quantity"
                value={form.quantity} onChange={handleChange} required placeholder="100"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Unit</label>
              <select name="unit" value={form.unit} onChange={handleChange} className="input-field mt-1">
                <option value="quintal">{t('units.quintal')}</option>
                <option value="kg">{t('units.kg')}</option>
                <option value="ton">{t('units.ton')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Expected Price (₹)</label>
              <input
                type="number" min="1" name="expectedPrice"
                value={form.expectedPrice} onChange={handleChange} required placeholder="2500"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Min Acceptable (₹)</label>
              <input
                type="number" min="1" name="minimumAcceptablePrice"
                value={form.minimumAcceptablePrice} onChange={handleChange} required placeholder="2300"
                className="input-field mt-1"
              />
            </div>
          </div>
        </div>

        {/* Quality & Harvest */}
        <div>
          <h2 className="text-base font-semibold text-gray-900">3. Quality & Storage</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">Declared Grade</label>
              <select name="qualityGrade" value={form.qualityGrade} onChange={handleChange} className="input-field mt-1">
                {['A', 'B', 'C', 'Standard', 'Organic'].map((g) => (
                  <option key={g} value={g}>{t(`grades.${g}`, g)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Moisture % (optional)</label>
              <input
                type="number" step="0.1" min="0" max="100" name="declaredMoisturePercent"
                value={form.declaredMoisturePercent} onChange={handleChange} placeholder="e.g. 12.5"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Harvest Date</label>
              <input type="date" name="harvestDate" value={form.harvestDate} onChange={handleChange} className="input-field mt-1" />
            </div>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Storage Conditions (optional)</label>
              <input
                name="storageConditions" value={form.storageConditions} onChange={handleChange}
                placeholder="e.g. Dry covered warehouse, jute bags"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Crop Photo URL (optional)</label>
              <input
                type="url"
                name="imageUrl" value={form.imageUrl} onChange={handleChange}
                placeholder="https://example.com/maize.jpg"
                className="input-field mt-1"
              />
            </div>
          </div>
        </div>

        {/* Pickup Location */}
        <div>
          <h2 className="text-base font-semibold text-gray-900">4. Pickup Location</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">State</label>
              <input name="state" value={form.state} onChange={handleChange} required className="input-field mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">District</label>
              <input name="district" value={form.district} onChange={handleChange} required className="input-field mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Village</label>
              <input name="village" value={form.village} onChange={handleChange} className="input-field mt-1" />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link to="/dashboard/marketplace" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={submitting} className="btn-primary flex items-center gap-2">
            <FiCheck />
            {submitting ? 'Publishing…' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
}
