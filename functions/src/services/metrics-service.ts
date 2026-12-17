/**
 * Metrics Service
 * Tracks performance metrics, error rates, and business metrics
 */

import { logger } from '../utils/logger.js';
import crypto from 'crypto';

// Hash function for anonymizing IDs
function hashId(id: string | number): string {
  return crypto.createHash('sha256').update(String(id)).digest('hex').substring(0, 16);
}

// In-memory metrics store (in production, use Redis or a metrics database)
interface MetricsStore {
  paymentIntents: {
    total: number;
    succeeded: number;
    failed: number;
    canceled: number;
    totalAmount: number;
    averageAmount: number;
    successRate: number;
  };
  refunds: {
    total: number;
    totalAmount: number;
    averageAmount: number;
  };
  transfers: {
    total: number;
    succeeded: number;
    failed: number;
    totalAmount: number;
    averageAmount: number;
    successRate: number;
  };
  payouts: {
    total: number;
    paid: number;
    failed: number;
    totalAmount: number;
    averageAmount: number;
    successRate: number;
  };
  webhooks: {
    total: number;
    processed: number;
    failed: number;
    averageProcessingTime: number;
    successRate: number;
  };
  apiRequests: {
    total: number;
    success: number;
    error: number;
    averageResponseTime: number;
    successRate: number;
  };
  errors: {
    total: number;
    byType: Record<string, number>;
    recent: Array<{
      timestamp: string;
      type: string;
      message: string;
      context?: Record<string, any>;
    }>;
  };
  performance: {
    averageResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    requestsPerSecond: number;
  };
}

// Initialize metrics store
const metrics: MetricsStore = {
  paymentIntents: {
    total: 0,
    succeeded: 0,
    failed: 0,
    canceled: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
  },
  refunds: {
    total: 0,
    totalAmount: 0,
    averageAmount: 0,
  },
  transfers: {
    total: 0,
    succeeded: 0,
    failed: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
  },
  payouts: {
    total: 0,
    paid: 0,
    failed: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
  },
  webhooks: {
    total: 0,
    processed: 0,
    failed: 0,
    averageProcessingTime: 0,
    successRate: 0,
  },
  apiRequests: {
    total: 0,
    success: 0,
    error: 0,
    averageResponseTime: 0,
    successRate: 0,
  },
  errors: {
    total: 0,
    byType: {},
    recent: [],
  },
  performance: {
    averageResponseTime: 0,
    p95ResponseTime: 0,
    p99ResponseTime: 0,
    requestsPerSecond: 0,
  },
};

// Response time tracking
const responseTimes: number[] = [];
const maxResponseTimes = 1000; // Keep last 1000 response times

// Request tracking
let requestCount = 0;
let lastRequestTime = Date.now();
let requestsPerSecond = 0;

/**
 * Track payment intent
 */
export function trackPaymentIntent(
  status: 'succeeded' | 'failed' | 'canceled',
  amount: number
): void {
  metrics.paymentIntents.total++;
  
  if (status === 'succeeded') {
    metrics.paymentIntents.succeeded++;
    metrics.paymentIntents.totalAmount += amount;
  } else if (status === 'failed') {
    metrics.paymentIntents.failed++;
  } else if (status === 'canceled') {
    metrics.paymentIntents.canceled++;
  }
  
  // Calculate averages
  if (metrics.paymentIntents.total > 0) {
    metrics.paymentIntents.averageAmount = metrics.paymentIntents.totalAmount / metrics.paymentIntents.succeeded;
    metrics.paymentIntents.successRate = (metrics.paymentIntents.succeeded / metrics.paymentIntents.total) * 100;
  }
  
  logger.info('Payment intent tracked', {
    status,
    amount: amount / 100, // Convert from cents
    total: metrics.paymentIntents.total,
    successRate: metrics.paymentIntents.successRate.toFixed(2) + '%',
  });
}

/**
 * Track refund
 */
export function trackRefund(amount: number): void {
  metrics.refunds.total++;
  metrics.refunds.totalAmount += amount;
  
  if (metrics.refunds.total > 0) {
    metrics.refunds.averageAmount = metrics.refunds.totalAmount / metrics.refunds.total;
  }
  
  logger.info('Refund tracked', {
    amount: amount / 100, // Convert from cents
    total: metrics.refunds.total,
    averageAmount: (metrics.refunds.averageAmount / 100).toFixed(2),
  });
}

/**
 * Track transfer
 */
export function trackTransfer(
  status: 'succeeded' | 'failed',
  amount: number
): void {
  metrics.transfers.total++;
  
  if (status === 'succeeded') {
    metrics.transfers.succeeded++;
    metrics.transfers.totalAmount += amount;
  } else if (status === 'failed') {
    metrics.transfers.failed++;
  }
  
  // Calculate averages
  if (metrics.transfers.total > 0) {
    metrics.transfers.averageAmount = metrics.transfers.totalAmount / metrics.transfers.succeeded;
    metrics.transfers.successRate = (metrics.transfers.succeeded / metrics.transfers.total) * 100;
  }
  
  logger.info('Transfer tracked', {
    status,
    amount: amount / 100, // Convert from cents
    total: metrics.transfers.total,
    successRate: metrics.transfers.successRate.toFixed(2) + '%',
  });
}

/**
 * Track payout
 */
export function trackPayout(
  status: 'paid' | 'failed',
  amount: number
): void {
  metrics.payouts.total++;
  
  if (status === 'paid') {
    metrics.payouts.paid++;
    metrics.payouts.totalAmount += amount;
  } else if (status === 'failed') {
    metrics.payouts.failed++;
  }
  
  // Calculate averages
  if (metrics.payouts.total > 0) {
    metrics.payouts.averageAmount = metrics.payouts.totalAmount / metrics.payouts.paid;
    metrics.payouts.successRate = (metrics.payouts.paid / metrics.payouts.total) * 100;
  }
  
  logger.info('Payout tracked', {
    status,
    amount: amount / 100, // Convert from cents
    total: metrics.payouts.total,
    successRate: metrics.payouts.successRate.toFixed(2) + '%',
  });
}

/**
 * Track webhook
 */
export function trackWebhook(
  success: boolean,
  processingTime: number
): void {
  metrics.webhooks.total++;
  
  if (success) {
    metrics.webhooks.processed++;
  } else {
    metrics.webhooks.failed++;
  }
  
  // Calculate average processing time
  const currentAvg = metrics.webhooks.averageProcessingTime;
  const total = metrics.webhooks.total;
  metrics.webhooks.averageProcessingTime = (currentAvg * (total - 1) + processingTime) / total;
  
  // Calculate success rate
  if (metrics.webhooks.total > 0) {
    metrics.webhooks.successRate = (metrics.webhooks.processed / metrics.webhooks.total) * 100;
  }
  
  logger.info('Webhook tracked', {
    success,
    processingTime: processingTime.toFixed(2) + 'ms',
    total: metrics.webhooks.total,
    successRate: metrics.webhooks.successRate.toFixed(2) + '%',
  });
}

/**
 * Track API request
 */
export function trackApiRequest(
  success: boolean,
  responseTime: number
): void {
  metrics.apiRequests.total++;
  
  if (success) {
    metrics.apiRequests.success++;
  } else {
    metrics.apiRequests.error++;
  }
  
  // Track response time
  responseTimes.push(responseTime);
  if (responseTimes.length > maxResponseTimes) {
    responseTimes.shift();
  }
  
  // Calculate average response time
  const currentAvg = metrics.apiRequests.averageResponseTime;
  const total = metrics.apiRequests.total;
  metrics.apiRequests.averageResponseTime = (currentAvg * (total - 1) + responseTime) / total;
  
  // Calculate percentiles
  if (responseTimes.length > 0) {
    const sorted = [...responseTimes].sort((a, b) => a - b);
    const p95Index = Math.floor(sorted.length * 0.95);
    const p99Index = Math.floor(sorted.length * 0.99);
    
    metrics.performance.p95ResponseTime = sorted[p95Index] || 0;
    metrics.performance.p99ResponseTime = sorted[p99Index] || 0;
    metrics.performance.averageResponseTime = metrics.apiRequests.averageResponseTime;
  }
  
  // Calculate success rate
  if (metrics.apiRequests.total > 0) {
    metrics.apiRequests.successRate = (metrics.apiRequests.success / metrics.apiRequests.total) * 100;
  }
  
  // Calculate requests per second
  requestCount++;
  const now = Date.now();
  const timeDiff = (now - lastRequestTime) / 1000;
  
  if (timeDiff >= 1) {
    requestsPerSecond = requestCount / timeDiff;
    metrics.performance.requestsPerSecond = requestsPerSecond;
    requestCount = 0;
    lastRequestTime = now;
  }
}

/**
 * Track error
 */
export function trackError(
  error: Error,
  context?: {
    type?: string;
    action?: string;
    userId?: string;
    bookingId?: string;
    paymentIntentId?: string;
    [key: string]: any;
  }
): void {
  metrics.errors.total++;
  
  const errorType = context?.type || error.name || 'Unknown';
  metrics.errors.byType[errorType] = (metrics.errors.byType[errorType] || 0) + 1;
  
  // Store recent errors (keep last 100)
  metrics.errors.recent.push({
    timestamp: new Date().toISOString(),
    type: errorType,
    message: error.message,
    context: context ? {
      ...context,
      userId: context.userId ? hashId(context.userId) : undefined,
      bookingId: context.bookingId ? hashId(context.bookingId) : undefined,
      paymentIntentId: context.paymentIntentId ? hashId(context.paymentIntentId) : undefined,
    } : undefined,
  });
  
  if (metrics.errors.recent.length > 100) {
    metrics.errors.recent.shift();
  }
  
  logger.error('Error tracked', {
    type: errorType,
    message: error.message,
    total: metrics.errors.total,
    byType: metrics.errors.byType,
  });
}

/**
 * Get all metrics
 */
export function getMetrics(): MetricsStore {
  return {
    ...metrics,
    errors: {
      ...metrics.errors,
      recent: metrics.errors.recent.slice(-10), // Return last 10 errors
    },
  };
}

/**
 * Get metrics summary
 */
export function getMetricsSummary(): {
  payments: {
    total: number;
    successRate: number;
    totalAmount: number;
    averageAmount: number;
  };
  refunds: {
    total: number;
    totalAmount: number;
    averageAmount: number;
  };
  transfers: {
    total: number;
    successRate: number;
    totalAmount: number;
    averageAmount: number;
  };
  payouts: {
    total: number;
    successRate: number;
    totalAmount: number;
    averageAmount: number;
  };
  webhooks: {
    total: number;
    successRate: number;
    averageProcessingTime: number;
  };
  api: {
    total: number;
    successRate: number;
    averageResponseTime: number;
    requestsPerSecond: number;
  };
  errors: {
    total: number;
    byType: Record<string, number>;
  };
} {
  return {
    payments: {
      total: metrics.paymentIntents.total,
      successRate: metrics.paymentIntents.successRate,
      totalAmount: metrics.paymentIntents.totalAmount,
      averageAmount: metrics.paymentIntents.averageAmount,
    },
    refunds: {
      total: metrics.refunds.total,
      totalAmount: metrics.refunds.totalAmount,
      averageAmount: metrics.refunds.averageAmount,
    },
    transfers: {
      total: metrics.transfers.total,
      successRate: metrics.transfers.successRate,
      totalAmount: metrics.transfers.totalAmount,
      averageAmount: metrics.transfers.averageAmount,
    },
    payouts: {
      total: metrics.payouts.total,
      successRate: metrics.payouts.successRate,
      totalAmount: metrics.payouts.totalAmount,
      averageAmount: metrics.payouts.averageAmount,
    },
    webhooks: {
      total: metrics.webhooks.total,
      successRate: metrics.webhooks.successRate,
      averageProcessingTime: metrics.webhooks.averageProcessingTime,
    },
    api: {
      total: metrics.apiRequests.total,
      successRate: metrics.apiRequests.successRate,
      averageResponseTime: metrics.apiRequests.averageResponseTime,
      requestsPerSecond: metrics.performance.requestsPerSecond,
    },
    errors: {
      total: metrics.errors.total,
      byType: metrics.errors.byType,
    },
  };
}

/**
 * Reset metrics (for testing)
 */
export function resetMetrics(): void {
  metrics.paymentIntents = {
    total: 0,
    succeeded: 0,
    failed: 0,
    canceled: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
  };
  metrics.refunds = {
    total: 0,
    totalAmount: 0,
    averageAmount: 0,
  };
  metrics.transfers = {
    total: 0,
    succeeded: 0,
    failed: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
  };
  metrics.payouts = {
    total: 0,
    paid: 0,
    failed: 0,
    totalAmount: 0,
    averageAmount: 0,
    successRate: 0,
  };
  metrics.webhooks = {
    total: 0,
    processed: 0,
    failed: 0,
    averageProcessingTime: 0,
    successRate: 0,
  };
  metrics.apiRequests = {
    total: 0,
    success: 0,
    error: 0,
    averageResponseTime: 0,
    successRate: 0,
  };
  metrics.errors = {
    total: 0,
    byType: {},
    recent: [],
  };
  metrics.performance = {
    averageResponseTime: 0,
    p95ResponseTime: 0,
    p99ResponseTime: 0,
    requestsPerSecond: 0,
  };
  responseTimes.length = 0;
  requestCount = 0;
  lastRequestTime = Date.now();
  requestsPerSecond = 0;
  
  logger.info('Metrics reset');
}

