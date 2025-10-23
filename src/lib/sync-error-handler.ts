export interface SyncError {
  id: string;
  userId: string;
  userType: 'stylist' | 'client';
  operation: string;
  error: string;
  context: any;
  timestamp: string;
  retryCount: number;
  status: 'pending' | 'retrying' | 'failed' | 'resolved';
}

export class SyncErrorHandler {
  private static retryAttempts = new Map<string, number>();
  private static maxRetries = 3;
  private static retryDelay = 1000; // Base delay in milliseconds
  private static errorLog: SyncError[] = [];
  
  /**
   * Handle sync error with retry logic and recovery
   */
  static async handleSyncError(
    error: any, 
    context: SyncContext
  ): Promise<{ success: boolean; error?: string }> {
    const errorId = this.generateErrorId(context);
    const attempts = this.retryAttempts.get(errorId) || 0;
    
    // Log error
    const syncError: SyncError = {
      id: errorId,
      userId: context.userId,
      userType: context.userType,
      operation: context.operation || 'unknown',
      error: error.message || error.toString(),
      context: context.data,
      timestamp: new Date().toISOString(),
      retryCount: attempts,
      status: 'pending'
    };
    
    this.errorLog.push(syncError);
    
    // Retry if under limit
    if (attempts < this.maxRetries) {
      this.retryAttempts.set(errorId, attempts + 1);
      syncError.status = 'retrying';
      
      console.log(`🔄 Retrying sync operation (attempt ${attempts + 1}/${this.maxRetries})`);
      
      // Exponential backoff
      const delay = this.retryDelay * Math.pow(2, attempts);
      await this.delay(delay);
      
      try {
        await this.retrySync(context);
        syncError.status = 'resolved';
        this.retryAttempts.delete(errorId);
        return { success: true };
      } catch (retryError) {
        return await this.handleSyncError(retryError, context);
      }
    } else {
      // Max retries exceeded
      syncError.status = 'failed';
      await this.notifyAdmin(syncError);
      return { success: false, error: 'Max retries exceeded' };
    }
  }
  
  /**
   * Retry sync operation
   */
  private static async retrySync(context: SyncContext): Promise<void> {
    try {
      // Import sync service dynamically to avoid circular dependencies
      const { ClerkDirectusSync } = await import('./clerk-directus-sync');
      
      switch (context.operation) {
        case 'user_update':
          await ClerkDirectusSync.syncUserUpdate(context.data);
          break;
        case 'profile_update':
          // Profile update handled by webhook
          console.log('Profile update handled by webhook');
          break;
        case 'stylist_onboarding':
          // Stylist onboarding handled by webhook
          console.log('Stylist onboarding handled by webhook');
          break;
        case 'client_preferences':
          // Client preferences handled by webhook
          console.log('Client preferences handled by webhook');
          break;
        case 'appointment':
          // Appointment sync handled by webhook
          console.log('Appointment sync handled by webhook');
          break;
        case 'favorite_stylist':
          // Favorite stylist sync handled by webhook
          console.log('Favorite stylist sync handled by webhook');
          break;
        default:
          throw new Error(`Unknown sync operation: ${context.operation}`);
      }
      
      console.log('✅ Sync retry successful');
    } catch (error) {
      console.error('❌ Sync retry failed:', error);
      throw error;
    }
  }
  
  /**
   * Log sync error with context
   */
  // private static async _logSyncError(error: any, context: SyncContext): Promise<void> {
  //   const errorLog = {
  //     error: error.message || error.toString(),
  //     context,
  //     timestamp: new Date().toISOString(),
  //     stack: error.stack
  //   };
  //   
  //   // Log to console
  //   console.error('Sync Error:', errorLog);
  //   
  //   // Log to external service (implement based on your logging solution)
  //   await this.logToExternalService(errorLog);
  // }
  
  /**
   * Log to external service
   */
  // private static async logToExternalService(errorLog: any): Promise<void> {
  //   try {
  //     // Implement your preferred logging service
  //     // Examples: Sentry, LogRocket, DataDog, etc.
  //     console.log('📝 Logging to external service:', errorLog);
  //   } catch (error) {
  //     console.error('❌ Failed to log to external service:', error);
  //   }
  // }
  
  /**
   * Notify admin of critical errors
   */
  private static async notifyAdmin(syncError: SyncError): Promise<void> {
    try {
      const notification = {
        type: 'critical_sync_error',
        userId: syncError.userId,
        operation: syncError.operation,
        error: syncError.error,
        retryCount: syncError.retryCount,
        timestamp: syncError.timestamp
      };
      
      // Send notification to admin
      console.error('🚨 Critical sync error requiring admin attention:', notification);
      
      // Implement your preferred notification method
      // Examples: Email, Slack, Discord, etc.
      await this.sendAdminNotification(notification);
    } catch (error) {
      console.error('❌ Failed to notify admin:', error);
    }
  }
  
  /**
   * Send admin notification
   */
  private static async sendAdminNotification(notification: any): Promise<void> {
    try {
      // Implement your preferred notification method
      console.log('📧 Sending admin notification:', notification);
    } catch (error) {
      console.error('❌ Failed to send admin notification:', error);
    }
  }
  
  /**
   * Generate unique error ID
   */
  private static generateErrorId(context: SyncContext): string {
    return `${context.userId}_${context.operation}_${Date.now()}`;
  }
  
  /**
   * Delay execution
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Get error statistics
   */
  static getErrorStatistics(): {
    totalErrors: number;
    pendingErrors: number;
    failedErrors: number;
    resolvedErrors: number;
    errorsByOperation: Record<string, number>;
    errorsByUserType: Record<string, number>;
  } {
    const totalErrors = this.errorLog.length;
    const pendingErrors = this.errorLog.filter(e => e.status === 'pending').length;
    const failedErrors = this.errorLog.filter(e => e.status === 'failed').length;
    const resolvedErrors = this.errorLog.filter(e => e.status === 'resolved').length;
    
    const errorsByOperation = this.errorLog.reduce((acc, error) => {
      acc[error.operation] = (acc[error.operation] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const errorsByUserType = this.errorLog.reduce((acc, error) => {
      acc[error.userType] = (acc[error.userType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return {
      totalErrors,
      pendingErrors,
      failedErrors,
      resolvedErrors,
      errorsByOperation,
      errorsByUserType
    };
  }
  
  /**
   * Clear resolved errors
   */
  static clearResolvedErrors(): void {
    this.errorLog = this.errorLog.filter(error => error.status !== 'resolved');
  }
  
  /**
   * Get errors for specific user
   */
  static getErrorsForUser(userId: string): SyncError[] {
    return this.errorLog.filter(error => error.userId === userId);
  }
  
  /**
   * Get errors by status
   */
  static getErrorsByStatus(status: SyncError['status']): SyncError[] {
    return this.errorLog.filter(error => error.status === status);
  }
  
  /**
   * Retry failed errors
   */
  static async retryFailedErrors(): Promise<{ success: number; failed: number }> {
    const failedErrors = this.getErrorsByStatus('failed');
    let success = 0;
    let failed = 0;
    
    for (const error of failedErrors) {
      try {
        const context: SyncContext = {
          userId: error.userId,
          userType: error.userType,
          operation: error.operation,
          data: error.context,
          timestamp: new Date().toISOString()
        };
        
        await this.retrySync(context);
        error.status = 'resolved';
        success++;
      } catch (retryError) {
        failed++;
        console.error('❌ Failed to retry error:', retryError);
      }
    }
    
    return { success, failed };
  }
}

export interface SyncContext {
  userId: string;
  userType: 'stylist' | 'client';
  operation: string;
  data: any;
  timestamp: string;
}
