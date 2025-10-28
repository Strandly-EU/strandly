/**
 * Production-safe logger utility
 * Only logs in development mode, sanitizes sensitive data in production
 */

const isDevelopment = import.meta.env.DEV;

// Sensitive patterns to sanitize
const SENSITIVE_PATTERNS = [
  /password/gi,
  /token/gi,
  /secret/gi,
  /api[_-]?key/gi,
  /auth[_-]?token/gi,
  /authorization/gi,
  /Bearer\s+\w+/gi,
  /clerk[_-]?secret/gi,
  /directus[_-]?token/gi,
  /webhook[_-]?secret/gi,
  /credential/gi,
];

/**
 * Sanitize sensitive data from logging
 */
function sanitizeData(data: any): any {
  if (!data) return data;
  
  if (typeof data === 'string') {
    let sanitized = data;
    SENSITIVE_PATTERNS.forEach(pattern => {
      if (pattern.test(sanitized)) {
        sanitized = sanitized.replace(pattern, (match) => {
          // Keep first few characters and mask the rest
          const keepLength = Math.min(4, match.length);
          return match.substring(0, keepLength) + '*'.repeat(match.length - keepLength);
        });
      }
    });
    return sanitized;
  }
  
  if (typeof data === 'object') {
    if (Array.isArray(data)) {
      return data.map(item => sanitizeData(item));
    }
    
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      // Check if key contains sensitive information
      const isSensitive = SENSITIVE_PATTERNS.some(pattern => pattern.test(key));
      if (isSensitive && typeof value === 'string') {
        sanitized[key] = value.substring(0, 4) + '*'.repeat(Math.max(0, value.length - 4));
      } else {
        sanitized[key] = sanitizeData(value);
      }
    }
    return sanitized;
  }
  
  return data;
}

/**
 * Safe logger that respects environment
 */
export const logger = {
  /**
   * Log info messages (only in development)
   */
  info: (...args: any[]) => {
    if (isDevelopment) {
      console.log('[INFO]', ...args.map(sanitizeData));
    }
  },
  
  /**
   * Log debug messages (only in development)
   */
  debug: (...args: any[]) => {
    if (isDevelopment) {
      console.debug('[DEBUG]', ...args.map(sanitizeData));
    }
  },
  
  /**
   * Log warning messages (always logged, but sanitized in production)
   */
  warn: (...args: any[]) => {
    console.warn('[WARN]', ...args.map(sanitizeData));
  },
  
  /**
   * Log error messages (always logged, but sanitized in production)
   */
  error: (...args: any[]) => {
    console.error('[ERROR]', ...args.map(sanitizeData));
  },
  
  /**
   * Log success messages (only in development)
   */
  success: (...args: any[]) => {
    if (isDevelopment) {
      console.log('[✅]', ...args.map(sanitizeData));
    }
  },
  
  /**
   * Log with emoji prefix (only in development)
   */
  emoji: (emoji: string, ...args: any[]) => {
    if (isDevelopment) {
      console.log(`[${emoji}]`, ...args.map(sanitizeData));
    }
  },
  
  /**
   * Console table (only in development)
   */
  table: (data: any, properties?: string[]) => {
    if (isDevelopment) {
      console.table(data, properties);
    }
  },
  
  /**
   * Console group (only in development)
   */
  group: (...args: any[]) => {
    if (isDevelopment) {
      console.group(...args.map(sanitizeData));
    }
  },
  
  /**
   * Console groupCollapsed (only in development)
   */
  groupCollapsed: (...args: any[]) => {
    if (isDevelopment) {
      console.groupCollapsed(...args.map(sanitizeData));
    }
  },
  
  /**
   * Console groupEnd (only in development)
   */
  groupEnd: () => {
    if (isDevelopment) {
      console.groupEnd();
    }
  },
};

/**
 * Check if we're in development mode
 */
export const isDev = () => isDevelopment;

/**
 * Check if we're in production mode
 */
export const isProd = () => !isDevelopment;

