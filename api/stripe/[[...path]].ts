import { NextRequest, NextResponse } from 'next/server';
import express from 'express';
import cors from 'cors';

// Environment variables
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const DIRECTUS_ADMIN_TOKEN = process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN || '';
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://api.strandlyeu.com';

if (!STRIPE_SECRET_KEY) {
  console.warn('⚠️ STRIPE_SECRET_KEY not set');
}

// Initialize Express app
const stripeApp = express();

// Middleware
stripeApp.use(express.json({ verify: (req: any, res, buf) => {
  (req as any).rawBody = buf;
}}));

stripeApp.use(cors({
  origin: [
    'https://app.strandlyeu.com',
    'https://www.strandlyeu.com',
    'https://strandlyeu.com',
    'https://dev.strandlyeu.com',
    'http://localhost:3000',
    'http://localhost:5173',
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Health check
stripeApp.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root route
stripeApp.get('/', (req, res) => {
  res.json({
    service: 'Stripe Server',
    version: '1.0.0',
    endpoints: [
      '/health',
      '/api/payments',
      '/api/connect',
      '/api/payouts',
      '/api/gdpr',
      '/api/metrics',
      '/api/webhook',
    ],
  });
});

// For now, return simple responses for Vercel
// Full implementation would port all routes from stripe-server
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname;

  if (path === '/health' || path === '/api/stripe/health') {
    return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString() });
  }

  if (path === '/' || path === '/api/stripe') {
    return NextResponse.json({
      service: 'Stripe Server',
      version: '1.0.0',
      endpoints: [
        '/health',
        '/api/payments',
        '/api/connect',
        '/api/payouts',
        '/api/gdpr',
        '/api/metrics',
        '/api/webhook',
      ],
    });
  }

  return NextResponse.json({ error: 'Not implemented yet - needs full port from stripe-server' }, { status: 501 });
}

export async function POST(req: NextRequest) {
  return NextResponse.json({ error: 'Not implemented yet - needs full port from stripe-server' }, { status: 501 });
}
