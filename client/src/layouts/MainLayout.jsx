/**
 * Main layout with sidebar navigation and top bar.
 * Wraps all authenticated pages.
 */
import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiHome, FiShoppingBag, FiBarChart2, FiAward, FiLogOut,
  FiMenu, FiX, FiUser, FiFileText, FiTrendingUp, FiCpu,
  FiMessageSquare, FiMic, FiTool, FiCreditCard, FiCheckCircle,
  FiTruck, FiUsers, FiAlertTriangle, FiShield,
} from 'react-icons/fi';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const navSections = [
  {
    titleKey: 'nav.trading',
    items: [
      { key: 'nav.dashboard', path: '/dashboard', icon: FiHome, end: true },
      { key: 'nav.easyMode', path: '/dashboard/easy-mode', icon: FiMic },
      { key: 'nav.marketplace', path: '/dashboard/marketplace', icon: FiShoppingBag },
      { key: 'nav.auctions', path: '/dashboard/auctions', icon: FiBarChart2 },
      { key: 'nav.transactions', path: '/dashboard/transactions', icon: FiFileText },
    ],
  },
  {
    titleKey: 'nav.aiVoice',
    items: [
      { key: 'nav.marketIntel', path: '/dashboard/market-intelligence', icon: FiTrendingUp },
      { key: 'nav.aiAssistant', path: '/dashboard/ai-assistant', icon: FiCpu },
      { key: 'nav.messages', path: '/dashboard/messages', icon: FiMessageSquare },
    ],
  },
  {
    titleKey: 'nav.services',
    items: [
      { key: 'nav.quality', path: '/dashboard/quality', icon: FiCheckCircle },
      { key: 'nav.logistics', path: '/dashboard/logistics', icon: FiTruck },
      { key: 'nav.community', path: '/dashboard/community', icon: FiUsers },
      { key: 'nav.rewards', path: '/dashboard/rewards', icon: FiAward },
      { key: 'nav.equipment', path: '/dashboard/equipment', icon: FiTool },
      { key: 'nav.wallet', path: '/dashboard/wallet', icon: FiCreditCard, roles: ['buyer', 'fpo', 'company', 'admin'] },
      { key: 'nav.disputes', path: '/dashboard/disputes', icon: FiAlertTriangle },
      { key: 'nav.admin', path: '/dashboard/admin', icon: FiShield, roles: ['admin'] },
      { key: 'nav.profile', path: '/dashboard/profile', icon: FiUser },
    ],
  },
];

export default function MainLayout() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t, i18n } = useTranslation();

  const handleLanguageChange = async (newLang) => {
    await i18n.changeLanguage(newLang);
    updateUser({ preferredLanguage: newLang });
    try {
      await api.patch('/auth/language-preference', { preferredLanguage: newLang });
    } catch {
      // Non-blocking: UI language still switches immediately
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar (collapsible drawer on all screen sizes) */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-gradient-to-b from-primary-900 to-primary-800 text-white shadow-xl transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Link to="/dashboard" className="text-lg font-bold tracking-wide flex items-center gap-2">
            <span>🌾</span>
            <span>AgriConnect AI</span>
          </Link>
          <button className="rounded-lg p-1 hover:bg-white/10" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <FiX size={20} />
          </button>
        </div>

        {/* Scrollable Navigation */}
        <nav className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {navSections.map((section) => {
            const visibleItems = section.items.filter(
              (item) => !item.roles || item.roles.includes(user?.role)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.titleKey}>
                <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-primary-200/70">
                  {t(section.titleKey)}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                          isActive
          ? 'bg-white/15 font-semibold text-white shadow-sm'
          : 'font-medium text-primary-100 hover:bg-white/10 hover:text-white'
        }`
                      }
                    >
                      <item.icon size={17} className="shrink-0" />
                      <span className="truncate">{item.key ? t(item.key) : item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Fixed Footer (no overlap) */}
        <div className="shrink-0 border-t border-white/10 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-primary-100 hover:bg-red-500/20 hover:text-white transition-colors"
          >
            <FiLogOut size={17} />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Overlay when sidebar is open */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <FiMenu size={22} />
            </button>
            <Link to="/dashboard" className="flex items-center gap-2 text-lg font-bold text-primary-700">
              <span>🌾</span>
              <span>AgriConnect AI</span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <select
              value={i18n.language?.slice(0, 2) || 'en'}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700"
              aria-label="Interface language"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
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
