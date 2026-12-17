import { onRequest } from 'firebase-functions/v2/https';

// Initialize Firebase Admin
import * as admin from 'firebase-admin';
admin.initializeApp();

// Webhook handler (Clerk)
import { createWebhookHandler } from './webhook';
import { createStripeServer } from './stripe';

// ===== WEBHOOK FUNCTIONS =====

// Clerk webhook handler
export const clerkWebhook = onRequest({
  cors: true,
  region: 'europe-west1',
}, (req: any, res: any) => {
  const webhookHandler = createWebhookHandler();
  webhookHandler(req, res);
});

// ===== STRIPE FUNCTIONS =====

// Stripe API server (payments, connect, payouts)
export const stripeApi = onRequest({
  cors: true,
  region: 'europe-west1',
}, (req: any, res: any) => {
  const stripeServer = createStripeServer();
  stripeServer(req, res);
});

// Stripe webhook handler
export const stripeWebhook = onRequest({
  cors: true,
  region: 'europe-west1',
}, (req: any, res: any) => {
  const stripeServer = createStripeServer();
  stripeServer(req, res);
});

// ===== HEALTH CHECK =====

export const health = onRequest({
  cors: true,
  region: 'europe-west1',
}, (req: any, res: any) => {
  res.json({
    status: 'ok',
    service: 'strandly-firebase-functions',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    functions: {
      clerkWebhook: 'https://europe-west1-YOUR_PROJECT_ID.cloudfunctions.net/clerkWebhook',
      stripeApi: 'https://europe-west1-YOUR_PROJECT_ID.cloudfunctions.net/stripeApi',
      stripeWebhook: 'https://europe-west1-YOUR_PROJECT_ID.cloudfunctions.net/stripeWebhook',
    }
  });
});
