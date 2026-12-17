/**
 * Metrics Routes
 * Provides endpoints for metrics and monitoring
 */

import { Router } from 'express';
import * as metricsController from '../controllers/metrics-controller.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Get all metrics (requires authentication)
// Note: In production, consider adding admin-only access
router.get(
  '/',
  authenticateToken,
  metricsController.getAllMetrics
);

// Get metrics summary (requires authentication)
router.get(
  '/summary',
  authenticateToken,
  metricsController.getMetricsSummaryController
);

// Reset metrics (requires authentication, for testing)
// Note: In production, consider adding admin-only access
router.post(
  '/reset',
  authenticateToken,
  metricsController.resetMetricsEndpoint
);

export { router as metricsRoutes };

