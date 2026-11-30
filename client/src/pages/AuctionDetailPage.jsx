/**
 * Auction Detail page – Stock-market-style Live Bidding Room.
 * Uses Socket.IO for real-time order-book updates and outbid notifications.
 */
import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FiArrowLeft, FiClock, FiTrendingUp, FiCheckCircle,
  FiXCircle, FiAward, FiUsers,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

export default function AuctionDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useTranslation();

  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bidAmount, setBidAmount] = useState('');
  const [deliveryTerms, setDeliveryTerms] = useState('Ex-Farm Pickup');
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');

  const loadAuction = useCallback(async () => {
    try {
      const res = await api.get(`/auctions/${id}`);
      const { auction: auc, bids: bidList } = res.data.data;
      setAuction(auc);
      setBids(bidList);

      const nextMin =
        auc.currentHighestBid > 0
          ? auc.currentHighestBid + auc.minBidIncrement
          : auc.startingPrice;
      setBidAmount(String(nextMin));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Auction not found');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAuction();
  }, [loadAuction]);

  // Real-time Socket.IO room subscription
  useEffect(() => {
    const socket = getSocket();
    socket.emit('join-auction', id);
    if (user?.id) {
      socket.emit('join-user', user.id);
    }

    const handleBidPlaced = (payload) => {
      if (payload.auctionId !== id) return;
      setAuction((prev) =>
        prev
          ? {
              ...prev,
              currentHighestBid: payload.currentHighestBid,
              totalBids: payload.totalBids,
            }
          : prev
      );
      setBids((prev) => {
        const updatedPrev = prev.map((b) =>
          b.status === 'ACTIVE' ? { ...b, status: 'OUTBID' } : b
        );
        return [payload.bid, ...updatedPrev];
      });
      toast.success(`New bid: ₹${payload.currentHighestBid.toLocaleString('en-IN')}`);
    };

    const handleCompleted = (payload) => {
      if (payload.auctionId !== id) return;
      toast.success(`Auction completed! Transaction: ${payload.transactionCode}`);
      loadAuction();
    };

    socket.on('bid:placed', handleBidPlaced);
    socket.on('auction:completed', handleCompleted);

    return () => {
      socket.emit('leave-auction', id);
      socket.off('bid:placed', handleBidPlaced);
      socket.off('auction:completed', handleCompleted);
    };
  }, [id, user?.id, loadAuction]);

  // Countdown timer
  useEffect(() => {
    if (!auction?.endTime) return;
    const updateTimer = () => {
      const diff = new Date(auction.endTime) - Date.now();
      if (diff <= 0) {
        setTimeLeft('Auction Ended');
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [auction?.endTime]);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const idempotencyKey = `${id}-${user?.id}-${bidAmount}-${Math.floor(Date.now() / 3000)}`;
      await api.post(`/auctions/${id}/bids`, {
        amountPerUnit: Number(bidAmount),
        deliveryTerms,
        idempotencyKey,
      });
      toast.success('Bid placed!');
      await loadAuction();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place bid');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptBid = async (bidId) => {
    if (!window.confirm('Accept this bid? This will lock the lot and create a transaction.')) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/auctions/${id}/accept-bid`, { bidId });
      const { transaction, invoice, shipment } = res.data.data;
      toast.success(
        `Deal finalized! ${transaction.transactionCode} | Invoice ${invoice?.invoiceNumber} | Shipment ${shipment?.shipmentCode}`,
        { duration: 6000 }
      );
      await loadAuction();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept bid');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectBid = async (bidId) => {
    if (!window.confirm('Reject this bid?')) return;
    setSubmitting(true);
    try {
      await api.post(`/auctions/${id}/reject-bid`, { bidId });
      toast.success('Bid rejected');
      await loadAuction();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject bid');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-gray-500">Loading bidding room…</div>;
  if (!auction) return <div className="card py-12 text-center">Auction not found.</div>;

  const isFarmerOwner =
    user?.id === auction.farmer?._id || user?._id === auction.farmer?._id;
  const canBid =
    !isFarmerOwner &&
    ['buyer', 'fpo', 'company'].includes(user?.role) &&
    auction.status === 'ACTIVE';

  const minNextBid =
    auction.currentHighestBid > 0
      ? auction.currentHighestBid + auction.minBidIncrement
      : auction.startingPrice;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link to="/dashboard/auctions" className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:underline">
        <FiArrowLeft /> Back to Auctions
      </Link>

      {/* Top Ticker Banner */}
      <div className="card bg-gradient-to-r from-primary-800 to-primary-700 text-white">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide">
              {auction.status}
            </span>
            <h1 className="mt-2 text-2xl font-bold">
              {auction.listing?.cropName} ({auction.listing?.quantity} {auction.listing?.unit})
            </h1>
            <p className="text-sm text-primary-100">
              Seller: {auction.farmer?.name} · {auction.listing?.location?.district}, {auction.listing?.location?.state}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 rounded-xl bg-white/10 p-4 text-center">
            <div>
              <p className="text-xs text-primary-100">Highest Bid</p>
              <p className="text-xl font-extrabold">
                {auction.currentHighestBid > 0
                  ? `₹${auction.currentHighestBid.toLocaleString('en-IN')}`
                  : `₹${auction.startingPrice.toLocaleString('en-IN')}*`}
              </p>
            </div>
            <div>
              <p className="text-xs text-primary-100">Total Bids</p>
              <p className="text-xl font-extrabold">{auction.totalBids}</p>
            </div>
            <div>
              <p className="text-xs text-primary-100 flex items-center justify-center gap-1">
                <FiClock /> Time Left
              </p>
              <p className="text-lg font-bold">{timeLeft}</p>
            </div>
          </div>
        </div>
      </div>

      {auction.status === 'COMPLETED' && (
        <div className="card border-green-300 bg-green-50 flex items-center justify-between">
          <div className="flex items-center gap-3 text-green-800">
            <FiAward size={24} />
            <div>
              <p className="font-bold">Auction Completed — Winning Bid Accepted!</p>
              <p className="text-sm">
                Agreed Price: ₹{auction.currentHighestBid.toLocaleString('en-IN')}/{auction.listing?.unit}
              </p>
            </div>
          </div>
          <Link to="/dashboard/transactions" className="btn-primary text-sm">
            View Transaction
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Live Order Book */}
        <div className="lg:col-span-2 card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FiTrendingUp className="text-primary-600" /> Live Order Book
            </h2>
            <span className="text-xs text-gray-500">
              Min increment: ₹{auction.minBidIncrement}/{auction.listing?.unit}
            </span>
          </div>

          {bids.length === 0 ? (
            <div className="rounded-lg bg-gray-50 py-10 text-center text-sm text-gray-500">
              No bids placed yet. Starting price is ₹{auction.startingPrice.toLocaleString('en-IN')}/{auction.listing?.unit}.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {bids.map((b, idx) => (
                <div
                  key={b._id}
                  className={`flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between ${
                    idx === 0 && b.status === 'ACTIVE' ? 'bg-green-50/70 -mx-3 px-3 rounded-lg' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900">
                        ₹{b.amountPerUnit.toLocaleString('en-IN')}/{auction.listing?.unit}
                      </span>
                      <span className="text-xs text-gray-500">
                        (Total: ₹{b.totalAmount.toLocaleString('en-IN')})
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          b.status === 'ACCEPTED'
                            ? 'bg-green-600 text-white'
                            : b.status === 'ACTIVE'
                            ? 'bg-blue-100 text-blue-800'
                            : b.status === 'REJECTED'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                      <FiUsers /> {b.buyer?.name || 'Buyer'} ({b.buyer?.state || 'India'}) · {b.deliveryTerms} ·{' '}
                      {new Date(b.createdAt).toLocaleTimeString('en-IN')}
                    </p>
                  </div>

                  {isFarmerOwner &&
                    auction.status === 'ACTIVE' &&
                    ['ACTIVE', 'OUTBID'].includes(b.status) && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAcceptBid(b._id)}
                          disabled={submitting}
                          className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                        >
                          <FiCheckCircle /> Accept
                        </button>
                        <button
                          onClick={() => handleRejectBid(b._id)}
                          disabled={submitting}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <FiXCircle /> Reject
                        </button>
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Buyer Bid Box / Farmer Summary */}
        <div className="card space-y-4 h-fit">
          {canBid ? (
            <>
              <h2 className="text-lg font-bold text-gray-900">Place Your Bid</h2>
              <p className="text-xs text-gray-500">
                Minimum next bid: <strong>₹{minNextBid.toLocaleString('en-IN')}/{auction.listing?.unit}</strong>
              </p>

              <form onSubmit={handlePlaceBid} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Bid Amount (₹/{auction.listing?.unit})
                  </label>
                  <input
                    type="number"
                    min={minNextBid}
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    required
                    className="input-field mt-1 font-bold text-lg"
                  />
                  <div className="mt-2 flex gap-2">
                    {[25, 50, 100].map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => setBidAmount(String((Number(bidAmount) || minNextBid) + inc))}
                        className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        +₹{inc}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Delivery Terms</label>
                  <select
                    value={deliveryTerms}
                    onChange={(e) => setDeliveryTerms(e.target.value)}
                    className="input-field mt-1"
                  >
                    <option value="Ex-Farm Pickup">{t('deliveryTerms.Ex-Farm Pickup')}</option>
                    <option value="Mandi Delivery">{t('deliveryTerms.Mandi Delivery')}</option>
                    <option value="Shared Transport">{t('deliveryTerms.Shared Transport')}</option>
                  </select>
                </div>

                <div className="rounded-lg bg-primary-50 p-3 text-sm">
                  <p className="text-xs text-primary-700">Estimated Total Order Value</p>
                  <p className="text-lg font-bold text-primary-900">
                    ₹{((Number(bidAmount) || 0) * (auction.listing?.quantity || 0)).toLocaleString('en-IN')}
                  </p>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? 'Submitting Bid…' : 'Submit Competitive Bid'}
                </button>
              </form>
            </>
          ) : isFarmerOwner ? (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-gray-900">Farmer Controls</h2>
              <p className="text-sm text-gray-600">
                The highest bid does not auto-sell your produce. Review the live bids on the left and click{' '}
                <strong>Accept</strong> when you are satisfied with the price and terms.
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-sm text-gray-600">
              <h2 className="text-lg font-bold text-gray-900">Bidding Info</h2>
              <p>Only verified Buyer, FPO, or Company accounts can place bids on active auctions.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
