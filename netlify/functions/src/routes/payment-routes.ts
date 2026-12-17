import { Request, Response, NextFunction, Router } from 'express';
import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import logger from '../utils/logger.js';

// Import controllers
import * as paymentController from '../controllers/payment-controller.js';
import { handleWebhook } from '../controllers/webhook-controller.js';

// Create router
const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Payment routes
router.post('/create-intent', paymentController.createPaymentIntent);
router.post('/confirm', paymentController.confirmPayment);
router.get('/:paymentIntentId', paymentController.getPaymentStatus);
router.post('/refund', paymentController.createRefund);

// Payment methods routes
router.get('/payment-methods/:customerId', paymentController.listPaymentMethods);
router.delete('/payment-methods/:paymentMethodId', paymentController.detachPaymentMethod);
router.post('/payment-methods/set-default', paymentController.setDefaultPaymentMethod);

/**
 * Webhook Routes
 * Note: Webhooks do NOT require authentication - they're called by Stripe
 * Authentication is handled via webhook signature verification
 */

// Stripe webhook endpoint
// Note: This needs to be before any body parser middleware that would parse req.body
// No authentication middleware - uses Stripe signature verification instead
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  handleWebhook
);

export { router as paymentRoutes };
