// Advanced audit logging system for data changes and security events
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export interface AuditLogEntry {
  id?: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, any>;
  created_at?: string;
}

export interface SecurityEvent {
  type: 'authentication' | 'authorization' | 'data_access' | 'data_modification' | 'security_violation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, any>;
  timestamp?: string;
}

class AuditLogger {
  private static instance: AuditLogger;
  private securityEvents: SecurityEvent[] = [];
  private isEnabled: boolean = true;

  private constructor() {
    this.setupSecurityMonitoring();
  }

  public static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger();
    }
    return AuditLogger.instance;
  }

  // Enable/disable audit logging
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  // Log data changes
  public async logDataChange(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    if (!this.isEnabled) return;

    try {
      const auditEntry: AuditLogEntry = {
        user_id: userId,
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        old_values: oldValues,
        new_values: newValues,
        ip_address: this.getClientIP(),
        user_agent: this.getUserAgent(),
        metadata: {
          ...metadata,
          timestamp: new Date().toISOString(),
          session_id: this.getSessionId()
        }
      };

      const { error } = await supabase
        .from('audit_logs')
        .insert(auditEntry);

      if (error) {
        console.error('Failed to log audit entry:', error);
      }
    } catch (error) {
      console.error('Audit logging error:', error);
    }
  }

  // Log security events
  public async logSecurityEvent(event: SecurityEvent): Promise<void> {
    if (!this.isEnabled) return;

    try {
      // Store in memory for real-time monitoring
      this.securityEvents.push({
        ...event,
        timestamp: new Date().toISOString()
      });

      // Log to database
      const { error } = await supabase
        .from('security_events')
        .insert({
          type: event.type,
          severity: event.severity,
          description: event.description,
          user_id: event.user_id,
          ip_address: event.ip_address || this.getClientIP(),
          user_agent: event.user_agent || this.getUserAgent(),
          metadata: {
            ...event.metadata,
            timestamp: new Date().toISOString()
          }
        });

      if (error) {
        console.error('Failed to log security event:', error);
      }

      // Alert on critical events
      if (event.severity === 'critical') {
        await this.sendSecurityAlert(event);
      }
    } catch (error) {
      console.error('Security event logging error:', error);
    }
  }

  // Get recent security events
  public getRecentSecurityEvents(limit: number = 50): SecurityEvent[] {
    return this.securityEvents
      .sort((a, b) => new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime())
      .slice(0, limit);
  }

  // Get security events by type
  public getSecurityEventsByType(type: string, limit: number = 50): SecurityEvent[] {
    return this.securityEvents
      .filter(event => event.type === type)
      .sort((a, b) => new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime())
      .slice(0, limit);
  }

  // Get security events by severity
  public getSecurityEventsBySeverity(severity: string, limit: number = 50): SecurityEvent[] {
    return this.securityEvents
      .filter(event => event.severity === severity)
      .sort((a, b) => new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime())
      .slice(0, limit);
  }

  // Setup real-time security monitoring
  private setupSecurityMonitoring(): void {
    // Monitor for suspicious patterns
    setInterval(() => {
      this.analyzeSecurityPatterns();
    }, 60000); // Check every minute

    // Monitor for failed authentication attempts
    this.monitorFailedAuth();
    
    // Monitor for unusual data access patterns
    this.monitorDataAccess();
  }

  // Analyze security patterns
  private analyzeSecurityPatterns(): void {
    const recentEvents = this.getRecentSecurityEvents(100);
    
    // Check for brute force attacks
    const failedAuths = recentEvents.filter(
      event => event.type === 'authentication' && 
      event.description.includes('failed')
    );
    
    if (failedAuths.length >= 10) {
      this.logSecurityEvent({
        type: 'security_violation',
        severity: 'high',
        description: `Potential brute force attack detected: ${failedAuths.length} failed authentication attempts in the last minute`,
        metadata: {
          failed_attempts: failedAuths.length,
          time_window: '1 minute'
        }
      });
    }

    // Check for unusual data access patterns
    const dataAccessEvents = recentEvents.filter(
      event => event.type === 'data_access'
    );
    
    if (dataAccessEvents.length >= 50) {
      this.logSecurityEvent({
        type: 'security_violation',
        severity: 'medium',
        description: `Unusual data access pattern detected: ${dataAccessEvents.length} data access events in the last minute`,
        metadata: {
          access_events: dataAccessEvents.length,
          time_window: '1 minute'
        }
      });
    }
  }

  // Monitor failed authentication attempts
  private monitorFailedAuth(): void {
    // This would integrate with your authentication system
    // For now, we'll use a placeholder
    console.log('Monitoring failed authentication attempts...');
  }

  // Monitor data access patterns
  private monitorDataAccess(): void {
    // This would integrate with your data access system
    // For now, we'll use a placeholder
    console.log('Monitoring data access patterns...');
  }

  // Send security alerts
  private async sendSecurityAlert(event: SecurityEvent): Promise<void> {
    try {
      // In a real implementation, this would send alerts via email, Slack, etc.
      console.warn('🚨 CRITICAL SECURITY EVENT:', {
        type: event.type,
        severity: event.severity,
        description: event.description,
        timestamp: new Date().toISOString()
      });

      // You could integrate with services like:
      // - Email notifications
      // - Slack webhooks
      // - SMS alerts
      // - PagerDuty integration
    } catch (error) {
      console.error('Failed to send security alert:', error);
    }
  }

  // Utility methods
  private getClientIP(): string {
    // In a real implementation, this would get the actual client IP
    return '127.0.0.1';
  }

  private getUserAgent(): string {
    return navigator.userAgent;
  }

  private getSessionId(): string {
    // In a real implementation, this would get the actual session ID
    return 'session-' + Math.random().toString(36).substr(2, 9);
  }
}

// Export singleton instance
export const auditLogger = AuditLogger.getInstance();

// Export convenience functions
export const logDataChange = auditLogger.logDataChange.bind(auditLogger);
export const logSecurityEvent = auditLogger.logSecurityEvent.bind(auditLogger);
export const getRecentSecurityEvents = auditLogger.getRecentSecurityEvents.bind(auditLogger);
export const getSecurityEventsByType = auditLogger.getSecurityEventsByType.bind(auditLogger);
export const getSecurityEventsBySeverity = auditLogger.getSecurityEventsBySeverity.bind(auditLogger);

export default auditLogger;
