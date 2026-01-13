/**
 * Express.js Webhook Server for Clerk Webhooks
 * 
 * Deploy this as a separate backend service to handle Clerk webhooks.
 * Recommended platforms: Render.com, Railway, Fly.io, or your own server.
 * 
 * Usage:
 * 1. Install dependencies: npm install
 * 2. Create .env file with environment variables (see .env.example)
 * 3. Start server: npm run dev (development) or npm start (production)
 * 
 * Environment Variables:
 * - PORT: Server port (default: 3001)
 * - CLERK_WEBHOOK_SECRET: Webhook signing secret from Clerk
 * - VITE_DIRECTUS_URL: Directus API URL
 * - VITE_DIRECTUS_TOKEN: Directus static token
 */

// Load environment variables from .env file (if exists)
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import { createExpressWebhookHandler, getWebhookDebugRecent, getWebhookDebugLast, debugInspectByClerkId } from './api/webhooks/clerk.js';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3001;

// Global CORS for browser-accessible endpoints (safe defaults)
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type', 'svix-id', 'svix-timestamp', 'svix-signature'] }));
app.options('*', cors());

// CRITICAL: For webhook routes, we must parse raw body to preserve signature
// This must be before any JSON parsing middleware
// Support both /webhooks/clerk and /api/webhooks/clerk routes
app.use(
  '/webhooks/clerk',
  express.raw({ type: 'application/json', limit: '1mb' }),
  createExpressWebhookHandler()
);

// Also support /api/webhooks/clerk for ngrok and proxy setups
app.use(
  '/api/webhooks/clerk',
  express.raw({ type: 'application/json', limit: '1mb' }),
  createExpressWebhookHandler()
);

// Middleware: Parse JSON for all other routes (health check, etc.)
app.use(express.json());

// Health check endpoints
app.get('/health', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({ 
    status: 'ok', 
    service: 'clerk-webhook-handler',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (_req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'clerk-webhook-handler',
    timestamp: new Date().toISOString(),
    endpoint: '/webhooks/clerk'
  });
});

// ===== Debug endpoints =====
// CAUTION: Do not expose in public environments unless needed.
// They are GET-only and contain minimal/redacted info by design.
app.get('/debug/webhooks/last', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({ last: getWebhookDebugLast() });
});

app.get('/debug/webhooks/recent', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({ recent: getWebhookDebugRecent() });
});

// Return last N lines from webhook-server.log (default 200)
app.get('/debug/webhooks/logs', (req, res) => {
  try {
    const n = Math.min(parseInt(String(req.query.n || '200'), 10) || 200, 2000);
    const logPath = path.resolve(process.cwd(), 'webhook-server.log');
    if (!fs.existsSync(logPath)) {
      return res.json({ lines: [], note: 'log file not found' });
    }
    const data = fs.readFileSync(logPath, 'utf8');
    const lines = data.split('\n');
    const tail = lines.slice(-n).filter(Boolean);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({ lines: tail });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Inspect whether a user exists in Directus by clerk_user_id
app.get('/debug/webhooks/inspect', async (req, res) => {
  try {
    const clerkId = String(req.query.clerk_user_id || '');
    if (!clerkId) return res.status(400).json({ error: 'clerk_user_id is required' });
    const result = await debugInspectByClerkId(clerkId);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json(result);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server with error handling for port conflicts
const server = app.listen(PORT, () => {
  console.log(`🚀 Clerk webhook server running on port ${PORT}`);
  console.log(`📡 Webhook endpoints:`);
  console.log(`   - http://localhost:${PORT}/webhooks/clerk`);
  console.log(`   - http://localhost:${PORT}/api/webhooks/clerk`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log(`\n🌐 Production webhook: https://webhooks.strandlyeu.com/api/webhooks/clerk`);
});

// Handle port already in use error
server.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use!`);
    console.error(`💡 Solutions:`);
    console.error(`   1. Kill the process using port ${PORT}: lsof -ti:${PORT} | xargs kill -9`);
    console.error(`   2. Use a different port: PORT=3002 npm run dev`);
    console.error(`   3. The existing server may already be running - check http://localhost:${PORT}/health`);
    process.exit(1);
  } else {
    console.error('❌ Server error:', err);
    process.exit(1);
  }
});

