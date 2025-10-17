#!/usr/bin/env node

/**
 * Simple Webhook Server for Development
 * Runs the Clerk webhook locally for testing
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;

// Enable CORS for localhost
app.use(cors({
  origin: ['http://localhost:8083', 'http://localhost:8087', 'http://localhost:3000'],
  credentials: true
}));

// Parse JSON bodies
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'webhook-server'
  });
});

// Webhook endpoint
app.post('/api/enhanced-clerk-webhook', async (req, res) => {
  try {
    console.log('🔔 Webhook received:', {
      type: req.body.type,
      userId: req.body.data?.id,
      email: req.body.data?.email_addresses?.[0]?.email_address
    });

    // Import and use the webhook handler
    const webhookHandler = require('./api/enhanced-clerk-webhook.js');
    await webhookHandler(req, res);
  } catch (error) {
    console.error('❌ Webhook handler error:', error);
    res.status(500).json({ error: 'Failed to process webhook.' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Webhook server running on port ${PORT}`);
  console.log(`🔗 Webhook URL: http://localhost:${PORT}/api/enhanced-clerk-webhook`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;

