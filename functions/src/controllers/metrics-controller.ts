/**
 * Metrics Controller
 * Provides endpoints for metrics and monitoring
 */

import { Request, Response } from 'express';
import { getMetrics, getMetricsSummary, resetMetrics } from '../services/metrics-service.js';
import { logger } from '../utils/logger.js';

/**
 * Get all metrics
 * Requires authentication and admin role
 */
export async function getAllMetrics(req: Request, res: Response): Promise<void> {
  try {
    const metrics = getMetrics();
    
    res.status(200).json({
      success: true,
      metrics,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error('Failed to get metrics', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to get metrics',
    });
  }
}

/**
 * Get metrics summary
 * Requires authentication
 */
export async function getMetricsSummaryController(req: Request, res: Response): Promise<void> {
  try {
    const summary = getMetricsSummary();
    
    res.status(200).json({
      success: true,
      summary,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error('Failed to get metrics summary', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to get metrics summary',
    });
  }
}

/**
 * Reset metrics
 * Requires authentication and admin role
 * For testing purposes only
 */
export async function resetMetricsEndpoint(req: Request, res: Response): Promise<void> {
  try {
    resetMetrics();
    
    res.status(200).json({
      success: true,
      message: 'Metrics reset successfully',
    });
  } catch (error: any) {
    logger.error('Failed to reset metrics', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to reset metrics',
    });
  }
}

