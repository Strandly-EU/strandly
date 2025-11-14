// Security configuration for the Strandly application
export const SecurityConfig = {
  // Authentication settings
  AUTH: {
    SESSION_DURATION: 24 * 60 * 60 * 1000, // 24 hours
    REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes before expiry
    MAX_LOGIN_ATTEMPTS: 5,
    LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
    REQUIRE_EMAIL_VERIFICATION: true,
    REQUIRE_PHONE_VERIFICATION: false,
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_REQUIRE_SPECIAL_CHARS: true,
    PASSWORD_REQUIRE_NUMBERS: true,
    PASSWORD_REQUIRE_UPPERCASE: true,
  },
  
  // Rate limiting settings
  RATE_LIMITS: {
    API_REQUESTS_PER_MINUTE: 60,
    API_REQUESTS_PER_HOUR: 1000,
    LOGIN_ATTEMPTS_PER_MINUTE: 5,
    LOGIN_ATTEMPTS_PER_HOUR: 20,
    PASSWORD_RESET_REQUESTS_PER_HOUR: 3,
    EMAIL_VERIFICATION_REQUESTS_PER_HOUR: 5,
  },
  
  // Data validation settings
  VALIDATION: {
    MAX_STRING_LENGTH: 1000,
    MAX_BIO_LENGTH: 500,
    MAX_COMMENT_LENGTH: 500,
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_FILE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
    MAX_FILES_PER_UPLOAD: 5,
    SANITIZE_HTML: true,
    SANITIZE_SCRIPTS: true,
    SANITIZE_STYLES: true,
  },
  
  // CORS settings
  CORS: {
    ALLOWED_ORIGINS: [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:8083',
      'http://localhost:8084',
      'https://strandly.netlify.app',
      'https://strandly.vercel.app',
    ],
    ALLOWED_METHODS: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    ALLOWED_HEADERS: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-User-ID',
      'X-Security-Token',
      'X-Request-ID',
    ],
    CREDENTIALS: true,
    MAX_AGE: 86400, // 24 hours
  },

  // WebSocket settings
  WEBSOCKET: {
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000,
    PING_INTERVAL: 30000,
    TIMEOUT: 10000,
    ALLOWED_ORIGINS: [
      'ws://localhost:8083',
      'ws://localhost:8084',
      'wss://strandly.netlify.app',
      'wss://strandly.vercel.app',
    ],
  },
  
  // Content Security Policy
  CSP: {
    DEFAULT_SRC: ["'self'"],
    SCRIPT_SRC: ["'self'", "'unsafe-inline'", "https://js.clerk.dev"],
    STYLE_SRC: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    FONT_SRC: ["'self'", "https://fonts.gstatic.com"],
    IMG_SRC: ["'self'", "data:", "https:", "blob:"],
    CONNECT_SRC: ["'self'", "https://api.clerk.dev", "https://*.clerk.accounts.dev", "https://strandly.onrender.com", "https://stripe.strandlyeu.com"],
    FRAME_SRC: ["'self'", "https://js.clerk.dev"],
    OBJECT_SRC: ["'none'"],
    BASE_URI: ["'self'"],
    FORM_ACTION: ["'self'"],
    UPGRADE_INSECURE_REQUESTS: true,
  },
  
  // Security headers
  SECURITY_HEADERS: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  },
  
  // Encryption settings
  ENCRYPTION: {
    ALGORITHM: 'AES-256-GCM',
    KEY_LENGTH: 32,
    IV_LENGTH: 16,
    TAG_LENGTH: 16,
    SALT_LENGTH: 32,
    ITERATIONS: 100000,
  },
  
  // Audit logging settings
  AUDIT: {
    LOG_ALL_REQUESTS: true,
    LOG_AUTH_EVENTS: true,
    LOG_DATA_ACCESS: true,
    LOG_ADMIN_ACTIONS: true,
    LOG_SECURITY_EVENTS: true,
    RETENTION_DAYS: 90,
    MAX_LOG_SIZE: 100 * 1024 * 1024, // 100MB
  },
  
  // Monitoring settings
  MONITORING: {
    ENABLE_REAL_TIME_MONITORING: true,
    ALERT_ON_SUSPICIOUS_ACTIVITY: true,
    ALERT_ON_RATE_LIMIT_VIOLATIONS: true,
    ALERT_ON_AUTH_FAILURES: true,
    ALERT_ON_DATA_BREACHES: true,
    MONITORING_INTERVAL: 60000, // 1 minute
  },
  
  // Backup and recovery
  BACKUP: {
    ENABLE_AUTOMATIC_BACKUPS: true,
    BACKUP_INTERVAL: 24 * 60 * 60 * 1000, // 24 hours
    BACKUP_RETENTION_DAYS: 30,
    ENCRYPT_BACKUPS: true,
    STORE_BACKUPS_SECURELY: true,
  },
  
  // Compliance settings
  COMPLIANCE: {
    GDPR_COMPLIANT: true,
    CCPA_COMPLIANT: true,
    HIPAA_COMPLIANT: false,
    PCI_DSS_COMPLIANT: false,
    DATA_RETENTION_POLICY: '7 years',
    RIGHT_TO_BE_FORGOTTEN: true,
    DATA_PORTABILITY: true,
  },
};

// Security utility functions
export const SecurityUtils = {
  // Generate secure random string
  generateSecureRandom: (length: number = 32): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const randomArray = new Uint8Array(length);
    crypto.getRandomValues(randomArray);
    
    for (let i = 0; i < length; i++) {
      result += chars[randomArray[i] % chars.length];
    }
    
    return result;
  },
  
  // Generate secure token
  generateSecureToken: (): string => {
    const timestamp = Date.now().toString();
    const random = SecurityUtils.generateSecureRandom(16);
    return btoa(`${timestamp}_${random}`);
  },
  
  // Hash password (simplified - use proper bcrypt in production)
  hashPassword: async (password: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },
  
  // Verify password
  verifyPassword: async (password: string, hash: string): Promise<boolean> => {
    const hashedPassword = await SecurityUtils.hashPassword(password);
    return hashedPassword === hash;
  },
  
  // Sanitize HTML
  sanitizeHTML: (html: string): string => {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  },
  
  // Validate email
  validateEmail: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },
  
  // Validate phone number
  validatePhone: (phone: string): boolean => {
    const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
  },
  
  // Validate password strength
  validatePasswordStrength: (password: string): { isValid: boolean; score: number; feedback: string[] } => {
    const feedback: string[] = [];
    let score = 0;
    
    if (password.length >= 8) score += 1;
    else feedback.push('Password must be at least 8 characters long');
    
    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Password must contain lowercase letters');
    
    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Password must contain uppercase letters');
    
    if (/[0-9]/.test(password)) score += 1;
    else feedback.push('Password must contain numbers');
    
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    else feedback.push('Password must contain special characters');
    
    return {
      isValid: score >= 4,
      score,
      feedback,
    };
  },
  
  // Check if string contains malicious content
  containsMaliciousContent: (input: string): boolean => {
    const maliciousPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
      /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
      /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
    ];
    
    return maliciousPatterns.some(pattern => pattern.test(input));
  },
  
  // Generate CSRF token
  generateCSRFToken: (): string => {
    return SecurityUtils.generateSecureToken();
  },
  
  // Validate CSRF token
  validateCSRFToken: (token: string, sessionToken: string): boolean => {
    // In a real implementation, you would validate the token against the session
    return token === sessionToken;
  },
};

// Security middleware for API calls
export const securityMiddleware = async (endpoint: string, options: RequestInit = {}) => {
  // Add security headers
  const secureOptions = {
    ...options,
    headers: {
      ...options.headers,
      'X-Security-Token': SecurityUtils.generateSecureToken(),
      'X-Request-ID': SecurityUtils.generateSecureToken(),
      'X-CSRF-Token': SecurityUtils.generateCSRFToken(),
    },
  };
  
  // Validate endpoint
  if (!endpoint.startsWith('/api/')) {
    throw new Error('Invalid API endpoint');
  }
  
  // Check for malicious content in request body
  if (options.body && typeof options.body === 'string') {
    if (SecurityUtils.containsMaliciousContent(options.body)) {
      throw new Error('Request contains malicious content');
    }
  }
  
  return secureOptions;
};

// Security event types
export const SecurityEventTypes = {
  // Authentication events
  LOGIN_SUCCESS: 'login_success',
  LOGIN_FAILURE: 'login_failure',
  LOGOUT: 'logout',
  PASSWORD_RESET: 'password_reset',
  EMAIL_VERIFICATION: 'email_verification',
  
  // Authorization events
  PERMISSION_DENIED: 'permission_denied',
  ROLE_CHANGE: 'role_change',
  ACCESS_GRANTED: 'access_granted',
  ACCESS_REVOKED: 'access_revoked',
  
  // Data events
  DATA_ACCESS: 'data_access',
  DATA_MODIFICATION: 'data_modification',
  DATA_DELETION: 'data_deletion',
  DATA_EXPORT: 'data_export',
  
  // Security events
  SUSPICIOUS_ACTIVITY: 'suspicious_activity',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
  MALICIOUS_REQUEST: 'malicious_request',
  SECURITY_BREACH: 'security_breach',
  
  // System events
  SYSTEM_STARTUP: 'system_startup',
  SYSTEM_SHUTDOWN: 'system_shutdown',
  CONFIGURATION_CHANGE: 'configuration_change',
  BACKUP_CREATED: 'backup_created',
  BACKUP_RESTORED: 'backup_restored',
} as const;

// Security threat levels
export const SecurityThreatLevels = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const;

// Security recommendations based on current configuration
export const getSecurityRecommendations = (): string[] => {
  const recommendations: string[] = [];
  
  if (!SecurityConfig.AUTH.REQUIRE_EMAIL_VERIFICATION) {
    recommendations.push('Enable email verification for better security');
  }
  
  if (SecurityConfig.RATE_LIMITS.API_REQUESTS_PER_MINUTE > 100) {
    recommendations.push('Consider reducing API rate limits for better security');
  }
  
  if (!SecurityConfig.VALIDATION.SANITIZE_HTML) {
    recommendations.push('Enable HTML sanitization to prevent XSS attacks');
  }
  
  if (!SecurityConfig.AUDIT.LOG_ALL_REQUESTS) {
    recommendations.push('Enable comprehensive audit logging');
  }
  
  if (!SecurityConfig.MONITORING.ENABLE_REAL_TIME_MONITORING) {
    recommendations.push('Enable real-time security monitoring');
  }
  
  if (!SecurityConfig.BACKUP.ENABLE_AUTOMATIC_BACKUPS) {
    recommendations.push('Enable automatic backups for data protection');
  }
  
  return recommendations;
};

// Export default security configuration
export default SecurityConfig;
