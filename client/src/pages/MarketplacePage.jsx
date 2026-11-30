/**
 * Marketplace page – browse, search, and filter crop listings.
 */
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiSearch, FiMapPin, FiPlus, FiFilter, FiCheckCircle } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const CROP_CATEGORIES = [
  'Rice', 'Wheat', 'Maize', 'Tomato', 'Onion', 'Cotton',
  'Sugarcane', 'Potato', 'Pulses', 'Fruits', 'Vegetables', 'Other',
];

const STATUS_BADGES = {
  AVAILABLE: 'bg-green-100 text-green-800',
  ACTIVE_AUCTION: 'bg-blue-100 text-blue-800',
  RESERVED: 'bg-amber-100 text-amber-800',
  SOLD: 'bg-gray-200 text-gray-700',
  CANCELLED: 'bg-red-100 text-red-700',
  EXPIRED: 'bg-gray-100 text-gray-500',
};

export default function MarketplacePage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    state: '',
    qualityGrade: '',
    maxPrice: '',
    sort: 'newest',
  });

  const fetchListings = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 12, sort: filters.sort };
      if (filters.q) params.q = filters.q;
      if (filters.category) params.category = filters.category;
      if (filters.state) params.state = filters.state;
      if (filters.qualityGrade) params.qualityGrade = filters.qualityGrade;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;

      const res = await api.get('/listings', { params });
      setListings(res.data.data.listings);
      setPagination(res.data.data.pagination);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load marketplace');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchListings(1);
  }, [fetchListings]);

  const handleFilterChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const resetFilters = () => {
    setFilters({ q: '', category: '', state: '', qualityGrade: '', maxPrice: '', sort: 'newest' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('marketplace.title')}</h1>
          <p className="text-sm text-gray-500">
            {t('marketplace.subtitle')} ({pagination.total})
          </p>
        </div>

        {['farmer', 'fpo', 'admin'].includes(user?.role) && (
          <Link to="/dashboard/listings/new" className="btn-primary inline-flex items-center gap-2 text-sm">
            <FiPlus /> {t('marketplace.listCrop')}
          </Link>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="card space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <FiSearch className="absolute left-3 top-3.5 text-gray-400" />
            <input
              name="q"
              value={filters.q}
              onChange={handleFilterChange}
              placeholder="Search crop, variety, district…"
              className="input-field pl-9"
            />
          </div>

          <select name="category" value={filters.category} onChange={handleFilterChange} className="input-field">
            <option value="">All Crops</option>
            {CROP_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <input
            name="state"
            value={filters.state}
            onChange={handleFilterChange}
            placeholder="State (e.g. Karnataka)"
            className="input-field"
          />

          <select name="qualityGrade" value={filters.qualityGrade} onChange={handleFilterChange} className="input-field">
            <option value="">All Grades</option>
            <option value="A">Grade A</option>
            <option value="B">Grade B</option>
            <option value="C">Grade C</option>
            <option value="Standard">Standard</option>
            <option value="Organic">Organic</option>
          </select>

          <select name="sort" value={filters.sort} onChange={handleFilterChange} className="input-field">
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="qty_desc">Quantity: High to Low</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <FiFilter />
            <span>Max Expected Price (₹/unit):</span>
            <input
              type="number"
              name="maxPrice"
              value={filters.maxPrice}
              onChange={handleFilterChange}
              placeholder="Any"
              className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <button type="button" onClick={resetFilters} className="font-medium text-primary-600 hover:underline">
            Reset Filters
          </button>
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="py-12 text-center text-gray-500">Loading crop listings…</div>
      ) : listings.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-gray-600 font-medium">No crop listings match your search.</p>
          <p className="mt-1 text-sm text-gray-400">Try clearing filters or check back soon.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <div key={item._id} className="card flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-700">
                      {item.category}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-gray-900">
                      {item.cropName} {item.variety ? `(${item.variety})` : ''}
                    </h3>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGES[item.status] || 'bg-gray-100'}`}>
                    {item.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Quantity</p>
                    <p className="font-semibold text-gray-900">
                      {item.quantity} {item.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Expected Price</p>
                    <p className="font-bold text-primary-700">
                      ₹{item.expectedPrice.toLocaleString('en-IN')}/{item.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Quality</p>
                    <p className="font-medium text-gray-800">{item.qualityGrade}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Min Price</p>
                    <p className="font-medium text-gray-700">
                      ₹{item.minimumAcceptablePrice.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
                  <FiMapPin />
                  <span>
                    {[item.location?.village, item.location?.district, item.location?.state]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-600">
                  <span>Seller: <strong>{item.farmer?.name || 'Farmer'}</strong></span>
                  {item.farmer?.isVerified && (
                    <FiCheckCircle className="text-green-600" title="Verified Account" />
                  )}
                </div>
              </div>

              <div className="mt-5">
                <Link
                  to={`/dashboard/listings/${item._id}`}
                  className="btn-primary block w-full text-center text-sm"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => fetchListings(p)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                p === pagination.page
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
