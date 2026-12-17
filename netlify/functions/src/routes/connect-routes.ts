/**
 * Stripe Connect Routes
 * Express routes for Stripe Connect endpoints
 */

import express, { Router } from 'express';
import * as connectController from '../controllers/connect-controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router: Router = express.Router();

/**
 * Connect Account Routes
 * Note: All Connect routes require authentication
 */

// Create Connect account
router.post('/create-account', authenticateToken, connectController.createConnectAccount);

// Create onboarding link
router.post('/create-onboarding-link', authenticateToken, connectController.createOnboardingLink);

// Get account status
router.get('/account-status/:stylistId', authenticateToken, connectController.getAccountStatus);

// Get account details
router.get('/account-details/:stylistId', authenticateToken, connectController.getAccountDetails);

// Update account
router.put('/account/:stylistId', authenticateToken, connectController.updateAccount);

// Create account session (embedded onboarding)
router.post('/account-session', authenticateToken, connectController.createAccountSession);

export { router as connectRoutes };

