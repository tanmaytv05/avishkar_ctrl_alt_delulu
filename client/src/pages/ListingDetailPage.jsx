/**
 * Listing Detail page – view full crop info, reserve lot (buyer), or cancel (owner).
 */
import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiMapPin, FiCheckCircle, FiLock, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ListingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [showAuctionForm, setShowAuctionForm] = useState(false);
  const [auctionHours, setAuctionHours] = useState('24');
  const [minIncrement, setMinIncrement] = useState('50');

  const fetchListing = async () => {
    try {
      const res = await api.get(`/listings/${id}`);
      setListing(res.data.data.listing);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Listing not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListing();
  }, [id]);

  const handleReserve = async () => {
    if (!window.confirm('Reserve this crop lot at the expected price?')) return;
    setActing(true);
    try {
      const res = await api.post(`/listings/${id}/reserve`);
      setListing(res.data.data.listing);
      toast.success('Lot reserved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not reserve lot');
    } finally {
      setActing(false);
    }
  };

  const handleStartAuction = async (e) => {
    e.preventDefault();
    setActing(true);
    try {
      const endTime = new Date(Date.now() + Number(auctionHours) * 60 * 60 * 1000).toISOString();
      const res = await api.post('/auctions', {
        listingId: id,
        startingPrice: listing.minimumAcceptablePrice,
        minBidIncrement: Number(minIncrement) || 50,
        endTime,
      });
      toast.success('Live auction started!');
      navigate(`/dashboard/auctions/${res.data.data.auction._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start auction');
    } finally {
      setActing(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this crop listing?')) return;
    setActing(true);
    try {
      await api.delete(`/listings/${id}`);
      toast.success('Listing cancelled');
      navigate('/dashboard/my-listings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel listing');
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-gray-500">Loading listing details…</div>;
  }

  if (!listing) {
    return (
      <div className="card py-12 text-center">
        <p className="text-gray-600">Listing not found.</p>
        <Link to="/dashboard/marketplace" className="btn-primary mt-4 inline-block">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === listing.farmer?._id || user?._id === listing.farmer?._id;
  const canReserve =
    !isOwner &&
    ['buyer', 'fpo', 'company'].includes(user?.role) &&
    listing.status === 'AVAILABLE';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/dashboard/marketplace" className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:underline">
        <FiArrowLeft /> Back to Marketplace
      </Link>

      <div className="card space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="inline-block rounded bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
              {listing.category}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-gray-900">
              {listing.cropName} {listing.variety ? `— ${listing.variety}` : ''}
            </h1>
            <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
              <FiMapPin />
              <span>
                {[listing.location?.village, listing.location?.district, listing.location?.state]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </div>
          </div>

          <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
            {listing.status}
          </span>
        </div>

        {/* Key Metrics */}
        <div className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-gray-500">Available Quantity</p>
            <p className="text-lg font-bold text-gray-900">{listing.quantity} {listing.unit}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Expected Price</p>
            <p className="text-lg font-bold text-primary-700">
              ₹{listing.expectedPrice.toLocaleString('en-IN')}/{listing.unit}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Min Acceptable Price</p>
            <p className="text-lg font-semibold text-gray-800">
              ₹{listing.minimumAcceptablePrice.toLocaleString('en-IN')}/{listing.unit}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Declared Quality</p>
            <p className="text-lg font-semibold text-gray-800">
              {listing.qualityGrade}
              {listing.declaredMoisturePercent !== undefined ? ` (${listing.declaredMoisturePercent}% moisture)` : ''}
            </p>
          </div>
        </div>

        {/* Additional Info */}
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900">Seller Information</h3>
            <p className="mt-2 flex items-center gap-1.5 text-gray-700">
              <strong>{listing.farmer?.name}</strong>
              {listing.farmer?.isVerified && <FiCheckCircle className="text-green-600" title="Verified" />}
            </p>
            <p className="text-gray-500">
              {listing.farmer?.district}, {listing.farmer?.state}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Preferred Language: {listing.farmer?.preferredLanguage?.toUpperCase()}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900">Storage & Harvest</h3>
            <p className="mt-2 text-gray-600">
              <strong>Harvest Date:</strong>{' '}
              {listing.harvestDate ? new Date(listing.harvestDate).toLocaleDateString('en-IN') : 'Not specified'}
            </p>
            <p className="mt-1 text-gray-600">
              <strong>Storage:</strong> {listing.storageConditions || 'Not specified'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <div className="text-xs text-gray-400">
            Listing ID: {listing._id}
          </div>

          <div className="flex flex-wrap gap-3">
            {canReserve && (
              <button
                onClick={handleReserve}
                disabled={acting}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                <FiLock /> {acting ? 'Reserving…' : 'Reserve Lot'}
              </button>
            )}

            {isOwner && listing.status === 'AVAILABLE' && (
              <>
                <button
                  onClick={() => setShowAuctionForm((v) => !v)}
                  disabled={acting}
                  className="btn-accent text-sm"
                >
                  Start Live Auction
                </button>
                <button
                  onClick={handleCancel}
                  disabled={acting}
                  className="btn-secondary flex items-center gap-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <FiTrash2 /> Cancel Listing
                </button>
              </>
            )}
          </div>
        </div>

        {showAuctionForm && isOwner && listing.status === 'AVAILABLE' && (
          <form onSubmit={handleStartAuction} className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
            <h3 className="font-semibold text-amber-900">Launch Live Auction</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-gray-700">Starting Price (₹/{listing.unit})</label>
                <input
                  type="text"
                  value={`₹${listing.minimumAcceptablePrice}`}
                  disabled
                  className="input-field mt-1 bg-gray-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700">Min Bid Increment (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={minIncrement}
                  onChange={(e) => setMinIncrement(e.target.value)}
                  className="input-field mt-1 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700">Duration (Hours)</label>
                <input
                  type="number"
                  min="1"
                  max="168"
                  value={auctionHours}
                  onChange={(e) => setAuctionHours(e.target.value)}
                  className="input-field mt-1 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAuctionForm(false)} className="btn-secondary text-xs">
                Close
              </button>
              <button type="submit" disabled={acting} className="btn-primary text-xs">
                {acting ? 'Launching…' : 'Launch Auction Now'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
