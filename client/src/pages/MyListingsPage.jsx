/**
 * My Listings page – farmer's own crop listings.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiPlus, FiEye } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function MyListingsPage() {
  const { t } = useTranslation();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/listings/my');
        setListings(res.data.data.listings);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load your listings');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('myListings.title')}</h1>
          <p className="text-sm text-gray-500">{t('myListings.subtitle')}</p>
        </div>
        <Link to="/dashboard/listings/new" className="btn-primary inline-flex items-center gap-2 text-sm">
          <FiPlus /> {t('myListings.addBtn')}
        </Link>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Loading your listings…</div>
      ) : listings.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-gray-600 font-medium">You haven't listed any crops yet.</p>
          <Link to="/dashboard/listings/new" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm">
            <FiPlus /> List Your First Crop
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <div key={item._id} className="card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary-700">{item.category}</span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                    {item.status}
                  </span>
                </div>
                <h3 className="mt-1 text-lg font-bold text-gray-900">{item.cropName}</h3>
                <p className="mt-2 text-sm text-gray-600">
                  {item.quantity} {item.unit} · ₹{item.expectedPrice.toLocaleString('en-IN')}/{item.unit}
                </p>
                {item.reservedBy && (
                  <p className="mt-2 text-xs text-amber-700">
                    Reserved by: <strong>{item.reservedBy.name}</strong> ({item.reservedBy.state})
                  </p>
                )}
              </div>
              <Link
                to={`/dashboard/listings/${item._id}`}
                className="btn-secondary mt-4 flex items-center justify-center gap-2 text-sm"
              >
                <FiEye /> View Details
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
