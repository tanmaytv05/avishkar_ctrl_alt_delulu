/**
 * Main application component with routing.
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layouts
import MainLayout from './layouts/MainLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyOtpPage from './pages/VerifyOtpPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import MarketplacePage from './pages/MarketplacePage';
import CreateListingPage from './pages/CreateListingPage';
import ListingDetailPage from './pages/ListingDetailPage';
import MyListingsPage from './pages/MyListingsPage';
import AuctionsPage from './pages/AuctionsPage';
import AuctionDetailPage from './pages/AuctionDetailPage';
import TransactionsPage from './pages/TransactionsPage';
import MarketIntelligencePage from './pages/MarketIntelligencePage';
import AiAssistantPage from './pages/AiAssistantPage';
import MessagesPage from './pages/MessagesPage';
import EasyModePage from './pages/EasyModePage';
import RewardsPage from './pages/RewardsPage';
import EquipmentStorePage from './pages/EquipmentStorePage';
import WalletPage from './pages/WalletPage';
import QualityPage from './pages/QualityPage';
import LogisticsPage from './pages/LogisticsPage';
import CommunityPage from './pages/CommunityPage';
import DisputesPage from './pages/DisputesPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

/** Protected route wrapper */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />

      {/* Protected – inside main layout */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="my-listings" element={<MyListingsPage />} />
        <Route path="listings/new" element={<CreateListingPage />} />
        <Route path="listings/:id" element={<ListingDetailPage />} />
        <Route path="auctions" element={<AuctionsPage />} />
        <Route path="auctions/:id" element={<AuctionDetailPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="market-intelligence" element={<MarketIntelligencePage />} />
        <Route path="ai-assistant" element={<AiAssistantPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="easy-mode" element={<EasyModePage />} />
        <Route path="rewards" element={<RewardsPage />} />
        <Route path="equipment" element={<EquipmentStorePage />} />
        <Route path="wallet" element={<WalletPage />} />
        <Route path="quality" element={<QualityPage />} />
        <Route path="logistics" element={<LogisticsPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="disputes" element={<DisputesPage />} />
        <Route path="admin" element={<AdminDashboardPage />} />
        {/* Future child routes will be added per module */}
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
