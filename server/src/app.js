/**
 * AgriConnect AI – Express Application Setup
 *
 * Central Express app configuration including middleware, routes and error handling.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import config from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Route imports (will be added as modules are implemented)
import authRoutes from './modules/auth/auth.routes.js';
import farmerRoutes from './modules/farmers/farmer.routes.js';
import buyerRoutes from './modules/buyers/buyer.routes.js';
import listingRoutes from './modules/listings/listing.routes.js';
import auctionRoutes from './modules/auctions/auction.routes.js';
import transactionRoutes from './modules/transactions/transaction.routes.js';
import marketDataRoutes from './modules/market-data/marketData.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import languageRoutes from './modules/languages/language.routes.js';
import messageRoutes from './modules/messages/message.routes.js';
import rewardRoutes from './modules/rewards/reward.routes.js';
import equipmentRoutes from './modules/equipment/equipment.routes.js';
import walletRoutes from './modules/wallet/wallet.routes.js';
import qualityRoutes from './modules/quality/quality.routes.js';
import logisticsRoutes from './modules/logistics/logistics.routes.js';
import communityRoutes from './modules/community/community.routes.js';
import disputeRoutes from './modules/admin/dispute.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

const app = express();

// Trust first proxy (Render, Railway, Nginx) for accurate rate-limiting IPs
app.set('trust proxy', 1);

const allowedOrigins = (config.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// --------------- SECURITY MIDDLEWARE ---------------
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// Rate limiting – general API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});
app.use('/api/', apiLimiter);

// --------------- BODY PARSING ---------------
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// --------------- LOGGING ---------------
if (config.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// --------------- HEALTH CHECK ---------------
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'AgriConnect AI server is running',
    environment: config.NODE_ENV,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// --------------- API ROUTES ---------------
app.use('/api/auth', authRoutes);
app.use('/api/farmers', farmerRoutes);
app.use('/api/buyers', buyerRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/market-data', marketDataRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/languages', languageRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/rewards', rewardRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/quality', qualityRoutes);
app.use('/api/logistics', logisticsRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/admin', adminRoutes);
// Future routes will be registered here as modules are built:
// app.use('/api/listings', listingRoutes);
// app.use('/api/auctions', auctionRoutes);
// app.use('/api/ai', aiRoutes);
// app.use('/api/languages', languageRoutes);
// app.use('/api/rewards', rewardRoutes);
// app.use('/api/equipment', equipmentRoutes);
// app.use('/api/wallet', walletRoutes);
// app.use('/api/shipments', logisticsRoutes);
// app.use('/api/community', communityRoutes);
// app.use('/api/admin', adminRoutes);

// --------------- ERROR HANDLING ---------------
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
