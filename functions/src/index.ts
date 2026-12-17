import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import { onRequest } from 'firebase-functions/v2/https';

// Initialize Firebase Admin
import * as admin from 'firebase-admin';
admin.initializeApp();

// Webhook handler (Clerk)
import { createWebhookHandler } from './webhook';
import { createStripeServer } from './stripe';

// CORS configuration
const corsOptions = {
  origin: true, // Allow all origins for Firebase Functions
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'svix-id', 'svix-timestamp', 'svix-signature', 'Stripe-Signature'],
};

// ===== WEBHOOK FUNCTIONS =====

// Clerk webhook handler
export const clerkWebhook = onRequest({
  cors: corsOptions,
  region: 'europe-west1',
}, (req, res) => {
  const webhookHandler = createWebhookHandler();
  webhookHandler(req, res);
});

// ===== STRIPE FUNCTIONS =====

// Stripe API server (payments, connect, payouts)
export const stripeApi = onRequest({
  cors: corsOptions,
  region: 'europe-west1',
}, (req, res) => {
  const stripeServer = createStripeServer();
  stripeServer(req, res);
});

// Stripe webhook handler
export const stripeWebhook = onRequest({
  cors: corsOptions,
  region: 'europe-west1',
}, (req, res) => {
  const stripeServer = createStripeServer();
  stripeServer(req, res);
});

// ===== HEALTH CHECK =====

export const health = onRequest({
  cors: corsOptions,
  region: 'europe-west1',
}, (req, res) => {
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
