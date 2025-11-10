/**
 * Payment Routes
 * Express routes for payment endpoints
 */

import express, { Router } from 'express';
import * as paymentController from '../stripe/payment-controller.js';
import * as stripeWebhook from '../webhooks/stripe-webhook.js';

const router: Router = express.Router();

/**
 * Payment Intent Routes
 */

// Create payment intent
router.post('/create-intent', paymentController.createPaymentIntent);

// Confirm payment
router.post('/confirm', paymentController.confirmPayment);

// Get payment status
router.get('/:paymentIntentId', paymentController.getPaymentStatus);

// Create refund
router.post('/refund', paymentController.createRefund);

/**
 * Payment Methods Routes
 */

// List customer payment methods
router.get('/payment-methods/:customerId', paymentController.listPaymentMethods);

// Detach payment method
router.delete('/payment-methods/:paymentMethodId', paymentController.detachPaymentMethod);

// Set default payment method
router.post('/payment-methods/set-default', paymentController.setDefaultPaymentMethod);

/**
 * Webhook Routes
 */

// Stripe webhook endpoint
// Note: This needs to be before any body parser middleware that would parse req.body
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhook.handleStripeWebhook
);

// Test webhook endpoint (development only)
router.post('/webhook/test', stripeWebhook.testWebhookEndpoint);

export default router;
