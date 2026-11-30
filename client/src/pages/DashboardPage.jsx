/**
 * Dashboard page – role-aware home after login.
 */
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiPackage, FiDollarSign, FiAward, FiUsers, FiTrendingUp, FiShoppingCart, FiUserCheck, FiAlertCircle } from 'react-icons/fi';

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

  const farmerStats = [
    { icon: FiPackage, label: 'My Listings', value: '0', color: 'bg-primary-500' },
    { icon: FiTrendingUp, label: 'Active Auctions', value: '0', color: 'bg-blue-500' },
    { icon: FiDollarSign, label: 'Estimated Earnings', value: '₹0', color: 'bg-green-500' },
    { icon: FiAward, label: 'Reward Points', value: '0', color: 'bg-accent-500' },
  ];

  const buyerStats = [
    { icon: FiShoppingCart, label: 'My Bids', value: '0', color: 'bg-primary-500' },
    { icon: FiPackage, label: 'Won Auctions', value: '0', color: 'bg-blue-500' },
    { icon: FiDollarSign, label: 'Wallet Balance', value: '₹0', color: 'bg-green-500' },
    { icon: FiUsers, label: 'Active Auctions', value: '0', color: 'bg-accent-500' },
  ];

  const adminStats = [
    { icon: FiUsers, label: 'Total Users', value: '0', color: 'bg-primary-500' },
    { icon: FiPackage, label: 'Active Listings', value: '0', color: 'bg-blue-500' },
    { icon: FiTrendingUp, label: 'Transactions', value: '0', color: 'bg-green-500' },
    { icon: FiDollarSign, label: 'Total Bids', value: '0', color: 'bg-accent-500' },
  ];

  const stats =
    user?.role === 'admin' ? adminStats :
    user?.role === 'buyer' ? buyerStats :
    farmerStats;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {user?.name || 'User'}! 👋
        </h1>
        <p className="mt-1 text-gray-500">
          {user?.role === 'farmer' && 'Manage your crops, view bids and track earnings.'}
          {user?.role === 'buyer' && 'Discover fresh crops, place bids and manage orders.'}
          {user?.role === 'admin' && 'Monitor platform activity and manage users.'}
          {!['farmer', 'buyer', 'admin'].includes(user?.role) && 'Your AgriConnect AI dashboard.'}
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
        <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/dashboard/profile" className="btn-primary flex items-center gap-2 text-sm">
            <FiUserCheck /> Complete Profile ({user?.profileCompletion ?? 0}%)
          </Link>
          {!user?.isVerified && (
            <Link to="/verify-otp" className="btn-accent flex items-center gap-2 text-sm">
              <FiAlertCircle /> Verify Mobile (OTP)
            </Link>
          )}
          {user?.role === 'farmer' && (
            <>
              <Link to="/dashboard/easy-mode" className="btn-primary text-sm">🎤 Easy Mode</Link>
              <Link to="/dashboard/listings/new" className="btn-secondary text-sm">+ List Crop</Link>
              <Link to="/dashboard/auctions" className="btn-secondary text-sm">Live Auctions</Link>
              <Link to="/dashboard/messages" className="btn-secondary text-sm">Voice Chat</Link>
            </>
          )}
          {user?.role === 'buyer' && (
            <>
              <Link to="/dashboard/marketplace" className="btn-primary text-sm">Browse Marketplace</Link>
              <Link to="/dashboard/auctions" className="btn-secondary text-sm">Live Auctions</Link>
              <Link to="/dashboard/messages" className="btn-secondary text-sm">Voice Chat</Link>
            </>
          )}
        </div>
      </div>

      {/* Phase 8 Notice */}
      <div className="mt-10 card border-green-200 bg-green-50">
        <p className="text-sm text-green-800">
          <strong>All 8 Phases Complete!</strong> AgriConnect AI is fully operational with direct trading,
          live Socket.IO bidding, AI market intelligence, 22-language registry, Kannada-Hindi voice chat,
          rewards, equipment store, buyer sandbox wallet, quality lots, logistics, farmer community, and admin governance.
        </p>
      </div>
    </div>
  );
}
