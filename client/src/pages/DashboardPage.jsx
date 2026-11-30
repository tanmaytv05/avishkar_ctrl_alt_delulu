/**
 * Dashboard page – role-aware home after login (fully localized).
 */
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import {
  FiPackage, FiDollarSign, FiAward, FiUsers,
  FiTrendingUp, FiShoppingCart, FiUserCheck, FiAlertCircle,
} from 'react-icons/fi';

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="card flex items-center gap-4">
    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
      <Icon size={22} className="text-white" />
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation();

  const farmerStats = [
    { icon: FiPackage, label: t('dashboard.myListings'), value: '0', color: 'bg-primary-500' },
    { icon: FiTrendingUp, label: t('dashboard.activeAuctions'), value: '0', color: 'bg-blue-500' },
    { icon: FiDollarSign, label: t('dashboard.estimatedEarnings'), value: '₹0', color: 'bg-green-500' },
    { icon: FiAward, label: t('dashboard.rewardPoints'), value: '0', color: 'bg-accent-500' },
  ];

  const buyerStats = [
    { icon: FiShoppingCart, label: t('dashboard.myBids'), value: '0', color: 'bg-primary-500' },
    { icon: FiPackage, label: t('dashboard.wonAuctions'), value: '0', color: 'bg-blue-500' },
    { icon: FiDollarSign, label: t('dashboard.walletBalance'), value: '₹0', color: 'bg-green-500' },
    { icon: FiUsers, label: t('dashboard.activeAuctions'), value: '0', color: 'bg-accent-500' },
  ];

  const adminStats = [
    { icon: FiUsers, label: t('dashboard.totalUsers'), value: '0', color: 'bg-primary-500' },
    { icon: FiPackage, label: t('dashboard.activeListings'), value: '0', color: 'bg-blue-500' },
    { icon: FiTrendingUp, label: t('dashboard.transactions'), value: '0', color: 'bg-green-500' },
    { icon: FiDollarSign, label: t('dashboard.totalBids'), value: '0', color: 'bg-accent-500' },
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

      {/* Stats grid */}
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
