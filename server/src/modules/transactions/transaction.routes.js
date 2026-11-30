/**
 * Transaction routes
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { getMyTransactions, getTransactionById } from './transaction.controller.js';

const router = Router();

router.get('/my', authenticate, getMyTransactions);
router.get('/:id', authenticate, getTransactionById);

export default router;
