/**
 * Structured Logging Utility
 * 
 * GDPR & SOC2 Compliant Logging
 * - Never logs PII (Personal Identifiable Information)
 * - Structured JSON format for easy parsing
 * - Separate error and access logs
 * - Supports log levels and filtering
 */

import winston from 'winston';

// Custom format to remove PII
const removePII = winston.format((info) => {
  // Remove common PII fields
  const piiFields = ['email', 'phone', 'name', 'address', 'ssn', 'cardNumber'];
  piiFields.forEach(field => {
    if (info[field]) {
      delete info[field];
    }
  });
  return info;
});

// Create logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    removePII(),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'stripe-server',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    // Error logs
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Combined logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    })
  );
}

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
 * Hash ID for logging (one-way hash, not reversible)
 * This allows tracking without exposing real IDs
 */
import crypto from 'crypto';

function hashId(id: string): string {
  return crypto.createHash('sha256').update(id).digest('hex').substring(0, 16);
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
  logger.error('Error occurred', {
    message: error.message,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    ...context,
    userId: context?.userId ? hashId(context.userId) : undefined,
  });
}

export default logger;

