/**
 * AI routes – conversational assistant and net-return buyer recommendations.
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { chatWithAssistant, recommendBuyers } from './ai.controller.js';
import { getMarketInsights } from '../market-data/marketData.controller.js';

const router = Router();

router.post('/chat', authenticate, chatWithAssistant);
router.post('/recommend-buyers', authenticate, recommendBuyers);
router.get('/market-insights', getMarketInsights);

export default router;
