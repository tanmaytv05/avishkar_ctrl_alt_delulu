/**
 * Dashboard page – role-aware home after login (clickable cards + live stats + localized).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  FiPackage, FiDollarSign, FiAward, FiUsers,
  FiTrendingUp, FiShoppingCart, FiUserCheck, FiAlertCircle,
} from 'react-icons/fi';

const StatCard = ({ icon: Icon, label, value, color, to }) => (
  <Link
    to={to}
    className="card flex items-center gap-4 hover:shadow-md hover:border-primary-300 transition-all cursor-pointer"
  >
    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
      <Icon size={22} className="text-white" />
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  </Link>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation();

  const [live, setLive] = useState({
    listingsCount: 0,
    activeAuctions: 0,
    earnings: 0,
    rewardPoints: 0,
    walletBalance: 0,
    transactionsCount: 0,
    totalUsers: 0,
    totalBids: 0,
  });

  useEffect(() => {
    const loadStats = async () => {
      try {
        if (user?.role === 'farmer') {
          const [lRes, aRes, tRes, rRes] = await Promise.allSettled([
            api.get('/listings/my'),
            api.get('/auctions', { params: { status: 'ACTIVE' } }),
            api.get('/transactions/my'),
            api.get('/rewards'),
          ]);
          const listingsCount = lRes.status === 'fulfilled' ? lRes.value.data.data.listings.length : 0;
          const activeAuctions = aRes.status === 'fulfilled' ? aRes.value.data.data.auctions.length : 0;
          const txns = tRes.status === 'fulfilled' ? tRes.value.data.data.transactions : [];
          const earnings = txns.reduce((sum, x) => sum + (x.totalAmount || 0), 0);
          const rewardPoints = rRes.status === 'fulfilled' ? rRes.value.data.data.account?.totalPoints || 0 : 0;
          setLive((p) => ({ ...p, listingsCount, activeAuctions, earnings, rewardPoints }));
        } else if (user?.role === 'buyer') {
          const [aRes, tRes, wRes] = await Promise.allSettled([
            api.get('/auctions', { params: { status: 'ACTIVE' } }),
            api.get('/transactions/my'),
            api.get('/wallet'),
          ]);
          const activeAuctions = aRes.status === 'fulfilled' ? aRes.value.data.data.auctions.length : 0;
          const transactionsCount = tRes.status === 'fulfilled' ? tRes.value.data.data.transactions.length : 0;
          const walletBalance = wRes.status === 'fulfilled' ? wRes.value.data.data.wallet?.balance || 0 : 0;
          setLive((p) => ({ ...p, activeAuctions, transactionsCount, walletBalance }));
        } else if (user?.role === 'admin') {
          const res = await api.get('/admin/dashboard');
          const m = res.data.data.metrics;
          setLive((p) => ({
            ...p,
            totalUsers: m.totalUsers,
            listingsCount: m.activeListings,
            transactionsCount: m.completedTransactions,
            totalBids: m.totalBids,
          }));
        }
      } catch {
        // Non-blocking fallback to 0s
      }
    };
    loadStats();
  }, [user?.role]);

  const farmerStats = [
    { icon: FiPackage, label: t('dashboard.myListings'), value: String(live.listingsCount), color: 'bg-primary-500', to: '/dashboard/my-listings' },
    { icon: FiTrendingUp, label: t('dashboard.activeAuctions'), value: String(live.activeAuctions), color: 'bg-blue-500', to: '/dashboard/auctions' },
    { icon: FiDollarSign, label: t('dashboard.estimatedEarnings'), value: `₹${live.earnings.toLocaleString('en-IN')}`, color: 'bg-green-500', to: '/dashboard/transactions' },
    { icon: FiAward, label: t('dashboard.rewardPoints'), value: String(live.rewardPoints), color: 'bg-accent-500', to: '/dashboard/rewards' },
  ];

  const buyerStats = [
    { icon: FiShoppingCart, label: t('dashboard.myBids'), value: String(live.activeAuctions), color: 'bg-primary-500', to: '/dashboard/auctions' },
    { icon: FiPackage, label: t('dashboard.wonAuctions'), value: String(live.transactionsCount), color: 'bg-blue-500', to: '/dashboard/transactions' },
    { icon: FiDollarSign, label: t('dashboard.walletBalance'), value: `₹${live.walletBalance.toLocaleString('en-IN')}`, color: 'bg-green-500', to: '/dashboard/wallet' },
    { icon: FiUsers, label: t('dashboard.activeAuctions'), value: String(live.activeAuctions), color: 'bg-accent-500', to: '/dashboard/auctions' },
  ];

  const adminStats = [
    { icon: FiUsers, label: t('dashboard.totalUsers'), value: String(live.totalUsers), color: 'bg-primary-500', to: '/dashboard/admin' },
    { icon: FiPackage, label: t('dashboard.activeListings'), value: String(live.listingsCount), color: 'bg-blue-500', to: '/dashboard/admin' },
    { icon: FiTrendingUp, label: t('dashboard.transactions'), value: String(live.transactionsCount), color: 'bg-green-500', to: '/dashboard/admin' },
    { icon: FiDollarSign, label: t('dashboard.totalBids'), value: String(live.totalBids), color: 'bg-accent-500', to: '/dashboard/admin' },
  ];

  const stats =
    user?.role === 'admin' ? adminStats :
    user?.role === 'buyer' ? buyerStats :
    farmerStats;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {t('dashboard.welcome')}, {user?.name || 'User'}! 👋
        </h1>
        <p className="mt-1 text-gray-500">
          {user?.role === 'farmer' && t('dashboard.farmerSubtitle')}
          {user?.role === 'buyer' && t('dashboard.buyerSubtitle')}
          {user?.role === 'admin' && t('dashboard.adminSubtitle')}
          {!['farmer', 'buyer', 'admin'].includes(user?.role) && t('dashboard.otherSubtitle')}
        </p>
      </div>

      {/* Stats grid – clickable cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Quick actions */}
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-gray-900">{t('dashboard.quickActions')}</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/dashboard/profile" className="btn-primary flex items-center gap-2 text-sm">
            <FiUserCheck /> {t('dashboard.completeProfile')} ({user?.profileCompletion ?? 0}%)
          </Link>
          {!user?.isVerified && (
            <Link to="/verify-otp" className="btn-accent flex items-center gap-2 text-sm">
              <FiAlertCircle /> {t('dashboard.verifyOtp')}
            </Link>
          )}
          {user?.role === 'farmer' && (
            <>
              <Link to="/dashboard/easy-mode" className="btn-primary text-sm">🎤 {t('dashboard.easyMode')}</Link>
              <Link to="/dashboard/listings/new" className="btn-secondary text-sm">{t('dashboard.listCrop')}</Link>
              <Link to="/dashboard/auctions" className="btn-secondary text-sm">{t('dashboard.liveAuctions')}</Link>
              <Link to="/dashboard/messages" className="btn-secondary text-sm">{t('dashboard.voiceChat')}</Link>
            </>
          )}
          {user?.role === 'buyer' && (
            <>
              <Link to="/dashboard/marketplace" className="btn-primary text-sm">{t('dashboard.browseMarketplace')}</Link>
              <Link to="/dashboard/auctions" className="btn-secondary text-sm">{t('dashboard.liveAuctions')}</Link>
              <Link to="/dashboard/messages" className="btn-secondary text-sm">{t('dashboard.voiceChat')}</Link>
            </>
          )}
        </div>
      </div>

      {/* Phase 8 Notice */}
      <div className="mt-10 card border-green-200 bg-green-50">
        <p className="text-sm text-green-800">
          <strong>All 8 Phases Complete!</strong> AgriConnect AI is fully operational with direct trading,
          live Socket.IO bidding, AI market intelligence, 22-language registry, Kannada-Hindi voice chat,
          rewards, equipment store, buyer sandbox wallet, quality lots, logistics, farmer community,
          automated invoicing & transportation, and admin governance.
        </p>
      </div>
    </div>
  );
}
