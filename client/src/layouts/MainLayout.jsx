/**
 * Main layout with sidebar navigation and top bar.
 * Wraps all authenticated pages.
 */
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiHome, FiShoppingBag, FiBarChart2, FiAward, FiLogOut,
  FiMenu, FiX, FiUser, FiFileText, FiTrendingUp, FiCpu,
} from 'react-icons/fi';
import { useState } from 'react';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: FiHome },
  { label: 'Marketplace', path: '/dashboard/marketplace', icon: FiShoppingBag },
  { label: 'Live Auctions', path: '/dashboard/auctions', icon: FiBarChart2 },
  { label: 'Market Intel', path: '/dashboard/market-intelligence', icon: FiTrendingUp },
  { label: 'AI Assistant', path: '/dashboard/ai-assistant', icon: FiCpu },
  { label: 'Transactions', path: '/dashboard/transactions', icon: FiFileText },
  { label: 'My Profile', path: '/dashboard/profile', icon: FiUser },
  // { label: 'Rewards', path: '/dashboard/rewards', icon: FiAward },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 transform bg-primary-800 text-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-6">
          <Link to="/dashboard" className="text-xl font-bold tracking-wide">
            🌾 AgriConnect AI
          </Link>
          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <FiX size={22} />
          </button>
        </div>

        <nav className="mt-6 space-y-1 px-3">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-6 left-0 w-full px-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <FiLogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-8">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <FiMenu size={22} />
          </button>
          <div className="hidden lg:block" />

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {user?.name} <span className="text-xs capitalize text-gray-400">({user?.role})</span>
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-primary-700">
              <FiUser size={18} />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
