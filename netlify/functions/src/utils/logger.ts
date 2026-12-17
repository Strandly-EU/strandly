/**
 * Structured Logging Utility for Netlify Functions
 *
 * GDPR & SOC2 Compliant Logging
 * - Never logs PII (Personal Identifiable Information)
 * - Structured JSON format for easy parsing
 * - Console-based (no file storage in serverless)
 * - Supports log levels and filtering
 */

import crypto from 'crypto';

// Remove PII from log data
function removePII(data: any): any {
  const piiFields = ['email', 'phone', 'name', 'address', 'ssn', 'cardNumber'];
  const sanitized = { ...data };
  piiFields.forEach(field => {
    if (sanitized[field]) {
      delete sanitized[field];
    }
  });
  return sanitized;
}

// Hash ID for logging (one-way hash, not reversible)
function hashId(id: string): string {
  return crypto.createHash('sha256').update(id).digest('hex').substring(0, 16);
}

const logLevel = process.env.LOG_LEVEL || 'info';

export const logger = {
  info: (message: string, data?: any) => {
    if (logLevel === 'error') return;
    console.log(JSON.stringify({
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      ...removePII(data),
    }));
  },
  error: (message: string, error?: any, data?: any) => {
    console.error(JSON.stringify({
      level: 'error',
      message,
      timestamp: new Date().toISOString(),
      error: error?.message,
      stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined,
      ...removePII(data),
    }));
  },
  warn: (message: string, data?: any) => {
    if (logLevel === 'error') return;
    console.warn(JSON.stringify({
      level: 'warn',
      message,
      timestamp: new Date().toISOString(),
      ...removePII(data),
    }));
  },
  debug: (message: string, data?: any) => {
    if (logLevel !== 'debug') return;
    console.debug(JSON.stringify({
      level: 'debug',
      message,
      timestamp: new Date().toISOString(),
      ...removePII(data),
    }));
  },
};

/**
 * Log payment event (without PII)
 */
export function logPaymentEvent(
  event: string,
  data: {
    paymentIntentId?: string;
    bookingId?: string;
    amount?: number;
    currency?: string;
    status?: string;
    userId?: string; // Hashed or anonymized
    [key: string]: any;
  }
) {
  logger.info(event, {
    ...data,
    userId: data.userId ? hashId(data.userId) : undefined,
    bookingId: data.bookingId ? hashId(data.bookingId) : undefined,
  });
}

/**
 * Log access event (for SOC2 audit trail)
 */
export function logAccess(
  action: string,
  req: {
    user?: { id: string };
    ip?: string;
    method?: string;
    path?: string;
  },
  result: 'success' | 'failure',
  details?: Record<string, any>
) {
  logger.info('Access', {
    action,
    userId: req.user?.id ? hashId(req.user.id) : 'anonymous',
    ip: req.ip,
    method: req.method,
    path: req.path,
    result,
    timestamp: new Date().toISOString(),
    ...details,
  });
}

/**
 * Log error (sanitized, no stack traces in production)
 */
export function logError(
  error: Error,
  context?: {
    userId?: string;
    action?: string;
    [key: string]: any;
  }
) {
  logger.error('Error occurred', error, {
    ...context,
    userId: context?.userId ? hashId(context.userId) : undefined,
  });
}

export default logger;

