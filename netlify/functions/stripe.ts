import { Handler } from '@netlify/functions';
import express from 'express';
import serverless from 'serverless-http';
import cors from 'cors';
import crypto from 'crypto';

// Import existing routes from stripe-server
import { paymentRoutes } from '../functions/src/routes/payment-routes';
import { connectRoutes } from '../functions/src/routes/connect-routes';
import { payoutRoutes } from '../functions/src/routes/payout-routes';
import { gdprRoutes } from '../functions/src/routes/gdpr-routes';
import { metricsRoutes } from '../functions/src/routes/metrics-routes';
import { webhookRoutes } from '../functions/src/routes/webhook-routes';
import { logger } from '../functions/src/utils/logger';
import { metricsMiddleware, errorTrackingMiddleware } from '../functions/src/middleware/metrics';
import { getMetricsSummary } from '../functions/src/services/metrics-service';

const stripeApp = express();

// Request ID middleware
stripeApp.use((req: any, res: any, next: any) => {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// CORS - simplified for Netlify
stripeApp.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Stripe-Signature'],
}));

// Apply metrics middleware
stripeApp.use(metricsMiddleware);

// Webhook route must come before JSON body parser
stripeApp.use('/api/webhook', webhookRoutes);

// JSON body parser for all other routes
stripeApp.use(express.json());

// Health check
stripeApp.get('/health', (req: any, res: any) => {
  try {
    const metrics = getMetricsSummary();
    const formatRate = (rate: number): string => {
      if (isNaN(rate) || rate === undefined || rate === null) return '0.00%';
      return rate.toFixed(2) + '%';
    };
    const formatTime = (time: number): string => {
      if (isNaN(time) || time === undefined || time === null) return '0.00ms';
      return time.toFixed(2) + 'ms';
    };
    res.json({
      status: 'ok',
      service: 'stripe-server',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      metrics: {
        payments: {
          total: metrics.payments.total || 0,
          successRate: formatRate(metrics.payments.successRate || 0),
        },
        api: {
          total: metrics.api.total || 0,
          successRate: formatRate(metrics.api.successRate || 0),
          averageResponseTime: formatTime(metrics.api.averageResponseTime || 0),
        },
        errors: {
          total: metrics.errors.total || 0,
        },
      },
    });
  } catch (error) {
    res.json({
      status: 'ok',
      service: 'stripe-server',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      metrics: 'unavailable',
    });
  }
});

// API Routes
stripeApp.use('/api/payments', paymentRoutes);
stripeApp.use('/api/connect', connectRoutes);
stripeApp.use('/api/payouts', payoutRoutes);
stripeApp.use('/api/gdpr', gdprRoutes);
stripeApp.use('/api/metrics', metricsRoutes);

// Root endpoint
stripeApp.get('/', (req: any, res: any) => {
  res.json({
    service: 'Stripe Server',
    version: '1.0.0',
    endpoints: {
      payments: '/api/payments',
      connect: '/api/connect',
      payouts: '/api/payouts',
      gdpr: '/api/gdpr',
      metrics: '/api/metrics',
      health: '/health',
    },
  });
});

// Error handling
stripeApp.use(errorTrackingMiddleware);

stripeApp.use((err: any, req: any, res: any, next: any) => {
  const requestId = req.id || crypto.randomUUID();
  logger.error('Server error:', err);
  res.status(err.status || 500).json({
    error: 'An internal server error occurred. Please try again.',
    code: err.code || 'INTERNAL_ERROR',
    requestId,
  });
});

// 404 handler
stripeApp.use((req: any, res: any) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
  });
});

// Wrap Express app with serverless-http
const serverlessHandler = serverless(stripeApp);

export const handler: Handler = async (event, context) => {
  return serverlessHandler(event, context);
};
