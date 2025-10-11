import { logAuditEvent } from './secure-directus-client';

// Security monitoring and threat detection
export class SecurityMonitor {
  private static instance: SecurityMonitor;
  private suspiciousActivities: Map<string, number> = new Map();
  private blockedIPs: Set<string> = new Set();
  private rateLimitViolations: Map<string, number> = new Map();
  
  private constructor() {
    this.initializeMonitoring();
  }
  
  public static getInstance(): SecurityMonitor {
    if (!SecurityMonitor.instance) {
      SecurityMonitor.instance = new SecurityMonitor();
    }
    return SecurityMonitor.instance;
  }
  
  private initializeMonitoring() {
    // Monitor for suspicious patterns
    this.monitorSuspiciousActivity();
    
    // Monitor for rate limit violations
    this.monitorRateLimits();
    
    // Monitor for authentication anomalies
    this.monitorAuthAnomalies();
    
    // Monitor for data access patterns
    this.monitorDataAccess();
  }
  
  // Monitor suspicious activities
  private monitorSuspiciousActivity() {
    // Track failed login attempts
    const originalConsoleError = console.error;
    console.error = (...args) => {
      const message = args.join(' ');
      if (message.includes('Authentication') || message.includes('permission')) {
        this.trackSuspiciousActivity('auth_failure', message);
      }
      originalConsoleError.apply(console, args);
    };
    
    // Monitor for SQL injection attempts
    window.addEventListener('error', (event) => {
      if (event.message?.includes('SQL') || event.message?.includes('injection')) {
        this.trackSuspiciousActivity('sql_injection_attempt', event.message);
      }
    });
    
    // Monitor for XSS attempts
    document.addEventListener('DOMContentLoaded', () => {
      const scripts = document.querySelectorAll('script');
      scripts.forEach(script => {
        if (script.innerHTML?.includes('<script') || script.innerHTML?.includes('javascript:')) {
          this.trackSuspiciousActivity('xss_attempt', script.innerHTML);
        }
      });
    });
  }
  
  // Monitor rate limits
  private monitorRateLimits() {
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const [resource, _config] = args;
      const url = typeof resource === 'string' ? resource : (resource as Request).url;
      
      try {
        const response = await originalFetch(...args);
        
        if (response.status === 429) {
          this.trackRateLimitViolation(url);
        }
        
        return response;
      } catch (error) {
        if ((error as any).message?.includes('rate limit')) {
          this.trackRateLimitViolation(url);
        }
        throw error;
      }
    };
  }
  
  // Monitor authentication anomalies
  private monitorAuthAnomalies() {
    // Track multiple login attempts from same IP
    // const loginAttempts = new Map<string, number>();
    
    // const _trackLoginAttempt = (ip: string) => {
    //   const attempts = loginAttempts.get(ip) || 0;
    //   loginAttempts.set(ip, attempts + 1);
    //   
    //   if (attempts > 5) {
    //     this.trackSuspiciousActivity('multiple_login_attempts', `IP: ${ip}, Attempts: ${attempts}`);
    //   }
    // };
    
    // Track unusual login times
    const currentHour = new Date().getHours();
    if (currentHour < 6 || currentHour > 22) {
      this.trackSuspiciousActivity('unusual_login_time', `Hour: ${currentHour}`);
    }
  }
  
  // Monitor data access patterns
  private monitorDataAccess() {
    // Track excessive data requests
    // const dataRequests = new Map<string, number>();
    
    // const _trackDataRequest = (endpoint: string) => {
    //   const requests = dataRequests.get(endpoint) || 0;
    //   dataRequests.set(endpoint, requests + 1);
    //   
    //   if (requests > 100) {
    //     this.trackSuspiciousActivity('excessive_data_requests', `Endpoint: ${endpoint}, Requests: ${requests}`);
    //   }
    // };
    
    // Monitor for unauthorized data access
    const originalConsoleLog = console.log;
    console.log = (...args) => {
      const message = args.join(' ');
      if (message.includes('Unauthorized') || message.includes('Forbidden')) {
        this.trackSuspiciousActivity('unauthorized_access', message);
      }
      originalConsoleLog.apply(console, args);
    };
  }
  
  // Track suspicious activities
  private trackSuspiciousActivity(type: string, details: string) {
    // const _key = `${type}_${Date.now()}`;
    const count = this.suspiciousActivities.get(type) || 0;
    this.suspiciousActivities.set(type, count + 1);
    
    // Log to console for debugging
    console.warn(`🚨 Security Alert: ${type}`, details);
    
    // Send to audit log
    this.logSecurityEvent(type, details);
    
    // Take action if threshold exceeded
    if (count > 10) {
      this.takeSecurityAction(type, details);
    }
  }
  
  // Track rate limit violations
  private trackRateLimitViolation(endpoint: string) {
    const violations = this.rateLimitViolations.get(endpoint) || 0;
    this.rateLimitViolations.set(endpoint, violations + 1);
    
    console.warn(`🚨 Rate Limit Violation: ${endpoint}`, `Violations: ${violations + 1}`);
    
    // Log to audit log
    this.logSecurityEvent('rate_limit_violation', `Endpoint: ${endpoint}, Violations: ${violations + 1}`);
    
    // Block IP if too many violations
    if (violations > 5) {
      this.blockIP(endpoint);
    }
  }
  
  // Log security events
  private async logSecurityEvent(type: string, details: string) {
    try {
      await logAuditEvent(
        'system', // System user
        'security_event',
        'security',
        type,
        null,
        {
          type,
          details,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          url: window.location.href,
        }
      );
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }
  
  // Take security actions
  private takeSecurityAction(type: string, details: string) {
    console.error(`🚨 Security Action Required: ${type}`, details);
    
    switch (type) {
      case 'multiple_login_attempts':
        this.blockIP(details);
        break;
      case 'sql_injection_attempt':
        this.blockIP(details);
        break;
      case 'xss_attempt':
        this.blockIP(details);
        break;
      case 'excessive_data_requests':
        this.throttleRequests();
        break;
      default:
        console.warn(`Unknown security threat: ${type}`);
    }
  }
  
  // Block IP address
  private blockIP(ip: string) {
    this.blockedIPs.add(ip);
    console.warn(`🚫 Blocked IP: ${ip}`);
    
    // Store in localStorage for persistence
    const blockedIPs = JSON.parse(localStorage.getItem('blocked_ips') || '[]');
    blockedIPs.push(ip);
    localStorage.setItem('blocked_ips', JSON.stringify(blockedIPs));
  }
  
  // Throttle requests
  private throttleRequests() {
    console.warn('🚫 Request throttling activated');
    
    // Add delay to all fetch requests
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
      return originalFetch(...args);
    };
  }
  
  // Check if IP is blocked
  public isIPBlocked(ip: string): boolean {
    return this.blockedIPs.has(ip);
  }
  
  // Get security statistics
  public getSecurityStats() {
    return {
      suspiciousActivities: Object.fromEntries(this.suspiciousActivities),
      blockedIPs: Array.from(this.blockedIPs),
      rateLimitViolations: Object.fromEntries(this.rateLimitViolations),
    };
  }
  
  // Clear security data
  public clearSecurityData() {
    this.suspiciousActivities.clear();
    this.rateLimitViolations.clear();
    localStorage.removeItem('blocked_ips');
  }
}

// Initialize security monitoring
export const securityMonitor = SecurityMonitor.getInstance();

// Security middleware for API calls
export const securityMiddleware = async (_endpoint: string, options: RequestInit = {}) => {
  // Check if IP is blocked
  const clientIP = await getClientIP();
  if (securityMonitor.isIPBlocked(clientIP)) {
    throw new Error('Access denied: IP blocked due to suspicious activity');
  }
  
  // Add security headers
  const secureOptions = {
    ...options,
    headers: {
      ...options.headers,
      'X-Security-Token': generateSecurityToken(),
      'X-Request-ID': generateRequestId(),
    },
  };
  
  return secureOptions;
};

// Generate security token
const generateSecurityToken = (): string => {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2);
  return btoa(`${timestamp}_${random}`);
};

// Generate request ID
const generateRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2)}`;
};

// Get client IP (simplified)
const getClientIP = async (): Promise<string> => {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (error) {
    return 'unknown';
  }
};

// Security event types
export const SecurityEventTypes = {
  AUTH_FAILURE: 'auth_failure',
  SQL_INJECTION_ATTEMPT: 'sql_injection_attempt',
  XSS_ATTEMPT: 'xss_attempt',
  MULTIPLE_LOGIN_ATTEMPTS: 'multiple_login_attempts',
  UNUSUAL_LOGIN_TIME: 'unusual_login_time',
  EXCESSIVE_DATA_REQUESTS: 'excessive_data_requests',
  UNAUTHORIZED_ACCESS: 'unauthorized_access',
  RATE_LIMIT_VIOLATION: 'rate_limit_violation',
} as const;

// Security threat levels
export const SecurityThreatLevels = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const;

// Security recommendations
export const getSecurityRecommendations = (): string[] => {
  const stats = securityMonitor.getSecurityStats();
  const recommendations: string[] = [];
  
  if (stats.suspiciousActivities.auth_failure > 5) {
    recommendations.push('Consider implementing CAPTCHA for login attempts');
  }
  
  if (stats.suspiciousActivities.sql_injection_attempt > 0) {
    recommendations.push('Review and sanitize all user inputs');
  }
  
  if (stats.suspiciousActivities.xss_attempt > 0) {
    recommendations.push('Implement Content Security Policy (CSP)');
  }
  
  if (stats.rateLimitViolations && Object.keys(stats.rateLimitViolations).length > 0) {
    recommendations.push('Implement stricter rate limiting');
  }
  
  if (stats.blockedIPs.length > 10) {
    recommendations.push('Consider implementing IP whitelisting');
  }
  
  return recommendations;
};
