/**
 * Market Data routes
 */
import { Router } from 'express';
import { getMarketPrices, getMarketInsights } from './marketData.controller.js';

const router = Router();

router.get('/prices', getMarketPrices);
router.get('/insights', getMarketInsights);

export default router;
