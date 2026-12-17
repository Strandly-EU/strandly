import { Request, Response } from 'express';
import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import * as crypto from 'crypto';

// Import existing routes from stripe-server
import { paymentRoutes } from './routes/payment-routes';
import { connectRoutes } from './routes/connect-routes';
import { payoutRoutes } from './routes/payout-routes';
import { gdprRoutes } from './routes/gdpr-routes';
import { metricsRoutes } from './routes/metrics-routes';
import { webhookRoutes } from './routes/webhook-routes';
import { logger } from './utils/logger';
import { metricsMiddleware, errorTrackingMiddleware } from './middleware/metrics';
import { getMetricsSummary } from './services/metrics-service';

const stripeApp = express();

// Request ID middleware
stripeApp.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  (req as any).id = crypto.randomUUID();
  res.setHeader('X-Request-ID', (req as any).id);
  next();
});

// CORS configuration
const allowedOrigins = [
  'https://strandlyeu.com',
  'https://dev.strandlyeu.com',
  'https://app.strandlyeu.com',
  process.env.FRONTEND_URL,
].filter(Boolean);

const isAllowedOrigin = (origin: string | undefined): boolean => {
  if (!origin) return false;
  if (allowedOrigins.includes(origin)) return true;
  if (origin.match(/^https:\/\/([a-zA-Z0-9-]+\.)?strandlyeu\.com$/)) return true;
  if (process.env.NODE_ENV === 'development' && origin.match(/^http:\/\/localhost(:\d+)?$/)) return true;
  return false;
};

stripeApp.use(cors({
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    if (!origin || isAllowedOrigin(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Stripe-Signature'],
  credentials: true,
}));

// Apply metrics middleware
stripeApp.use(metricsMiddleware);

// Webhook route must come before JSON body parser
stripeApp.use('/api/webhook', webhookRoutes);

// JSON body parser for all other routes
stripeApp.use(express.json());

// Health check
stripeApp.get('/health', (req, res) => {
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
stripeApp.get('/', (req, res) => {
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

stripeApp.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const requestId = (req as any).id || crypto.randomUUID();
  logger.error('Server error:', err);
  res.status(err.status || 500).json({
    error: 'An internal server error occurred. Please try again.',
    code: err.code || 'INTERNAL_ERROR',
    requestId,
  });
});

// 404 handler
stripeApp.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
  });
});

export function createStripeServer() {
  return stripeApp;
}
