/**
 * Payout Routes
 * Express routes for payout endpoints
 */

import express, { Router } from 'express';
import * as payoutController from '../controllers/payout-controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router: Router = express.Router();

/**
 * Payout Routes
 * Note: All payout routes require authentication
 */

// Get payouts for a stylist
router.get('/:stylistId', authenticateToken, payoutController.getPayouts);

// Get payout details
router.get('/details/:payoutId', authenticateToken, payoutController.getPayoutDetails);

export { router as payoutRoutes };

