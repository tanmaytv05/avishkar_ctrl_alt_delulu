/**
 * Auctions page – browse active and upcoming live crop auctions.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiClock, FiTrendingUp, FiMapPin, FiArrowRight } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

const formatTimeLeft = (endTime) => {
  const diff = new Date(endTime) - Date.now();
  if (diff <= 0) return 'Ended';
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hrs}h ${mins}m left`;
};

export default function AuctionsPage() {
  const { t } = useTranslation();
  const [auctions, setAuctions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get('/auctions', { params: { status: statusFilter } });
        setAuctions(res.data.data.auctions);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load auctions');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('auctions.title')}</h1>
          <p className="text-sm text-gray-500">
            {t('auctions.subtitle')}
          </p>
        </div>

        <div className="flex gap-2">
          {['ACTIVE', 'COMPLETED', 'SCHEDULED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {t(`auctionStatuses.${st}`, st)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Loading auctions…</div>
      ) : auctions.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="font-medium text-gray-600">No {statusFilter.toLowerCase()} auctions found.</p>
          <p className="mt-1 text-sm text-gray-400">
            Farmers can start a live auction from any available crop listing.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {auctions.map((a) => (
            <div key={a._id} className="card flex flex-col justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                    <FiTrendingUp /> {a.status}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                    <FiClock /> {formatTimeLeft(a.endTime)}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-gray-900">
                  {a.listing?.cropName || 'Crop'}{' '}
                  {a.listing?.variety ? `(${a.listing.variety})` : ''}
                </h3>

                <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                  <FiMapPin />
                  <span>
                    {a.listing?.location?.district}, {a.listing?.location?.state}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Quantity</p>
                    <p className="font-semibold text-gray-900">
                      {a.listing?.quantity} {a.listing?.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Starting Price</p>
                    <p className="font-medium text-gray-700">
                      ₹{a.startingPrice.toLocaleString('en-IN')}/{a.listing?.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Current Highest Bid</p>
                    <p className="font-bold text-primary-700">
                      {a.currentHighestBid > 0
                        ? `₹${a.currentHighestBid.toLocaleString('en-IN')}`
                        : 'No bids yet'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Total Bids</p>
                    <p className="font-semibold text-gray-900">{a.totalBids}</p>
                  </div>
                </div>
              </div>

              <Link
                to={`/dashboard/auctions/${a._id}`}
                className="btn-primary mt-5 flex items-center justify-center gap-2 text-sm"
              >
                Enter Bidding Room <FiArrowRight />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
