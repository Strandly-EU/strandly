import { logger } from '@/utils/logger';

// Enterprise-grade authentication service with circuit breaker and retry logic
import { AuthStateMachine, type AuthState, type AuthContext } from './auth-state-machine';
import type { User } from '../types/user';

export interface AuthServiceConfig {
  directusUrl: string;
  clerkPublishableKey: string;
  maxRetries: number;
  retryDelayBase: number;
  circuitBreakerThreshold: number;
  circuitBreakerTimeout: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
  retryAfter?: number;
}

export class AuthService {
  private stateMachine: AuthStateMachine;
  private config: AuthServiceConfig;
  private retryTimeout: NodeJS.Timeout | null = null;
  private refreshTimeout: NodeJS.Timeout | null = null;

  constructor(config: AuthServiceConfig) {
    this.config = config;
    this.stateMachine = new AuthStateMachine();
  }

  // Subscribe to state changes
  subscribe(listener: (state: AuthState, context: AuthContext) => void) {
    return this.stateMachine.subscribe(listener);
  }

  // Get current state
  getState() {
    return this.stateMachine.getState();
  }

  // Initialize authentication
  async initialize(): Promise<AuthResult> {
    try {
      this.stateMachine.transition('AUTHENTICATE');
      
      // Check for existing session
      const token = this.getStoredToken();
      if (token) {
        const user = await this.validateToken(token);
        if (user) {
          this.stateMachine.transition('AUTHENTICATE_SUCCESS', { user });
          this.scheduleTokenRefresh();
          return { success: true, user };
        }
      }
      
      this.stateMachine.transition('AUTHENTICATE_FAILURE', { error: 'No valid session found' });
      return { success: false, error: 'No valid session found' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Initialization failed';
      this.stateMachine.transition('AUTHENTICATE_FAILURE', { error: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  // Login user with enterprise-grade error handling
  async login(credentials: LoginCredentials): Promise<AuthResult> {
    const { email, password } = credentials;
    
    try {
      this.stateMachine.transition('AUTHENTICATE');
      
      // Validate input
      if (!email || !password) {
        throw new Error('Email and password are required');
      }
      
      // Attempt login with retry logic
      const result = await this.attemptLoginWithRetry(email, password);
      
      if (result.success && result.user && result.user.token) {
        this.storeToken(result.user.token);
        this.scheduleTokenRefresh();
        return result;
      } else {
        this.stateMachine.transition('AUTHENTICATE_FAILURE', { error: result.error || 'Login failed' });
        return result;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      this.stateMachine.transition('AUTHENTICATE_FAILURE', { error: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  // Logout user
  async logout(): Promise<void> {
    try {
      // Clear stored token
      this.clearStoredToken();
      
      // Clear timeouts
      if (this.retryTimeout) {
        clearTimeout(this.retryTimeout);
        this.retryTimeout = null;
      }
      
      if (this.refreshTimeout) {
        clearTimeout(this.refreshTimeout);
        this.refreshTimeout = null;
      }
      
      this.stateMachine.transition('LOGOUT');
    } catch (error) {
      logger.error('Logout error:', error);
      // Still transition to logout state even if there's an error
      this.stateMachine.transition('LOGOUT');
    }
  }

  // Refresh token with circuit breaker
  async refreshToken(): Promise<AuthResult> {
    try {
      this.stateMachine.transition('REFRESH_SUCCESS', { user: null });
      
      const token = this.getStoredToken();
      if (!token) {
        throw new Error('No token to refresh');
      }
      
      const user = await this.validateToken(token);
      if (user) {
        this.stateMachine.transition('REFRESH_SUCCESS', { user });
        this.scheduleTokenRefresh();
        return { success: true, user };
      } else {
        throw new Error('Token validation failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
      this.stateMachine.transition('REFRESH_FAILURE', { error: errorMessage });
      return { success: false, error: errorMessage };
    }
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    const state = this.stateMachine.getState();
    return state === 'authenticated';
  }

  // Get current user
  getCurrentUser(): User | null {
    const context = this.stateMachine.getContext();
    return context.user;
  }

  // Get error message
  getError(): string | null {
    return this.stateMachine.getError();
  }

  // Reset authentication state
  reset() {
    this.stateMachine.reset();
    this.clearTimeouts();
  }

  // Private methods for enterprise patterns

  private async attemptLoginWithRetry(email: string, password: string): Promise<AuthResult> {
    let lastError: string | null = null;
    
    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      try {
        const user = await this.performLogin(email, password);
        return { success: true, user };
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Login failed';
        
        // Check if we should retry
        if (attempt < this.config.maxRetries && this.stateMachine.shouldRetry()) {
          const delay = this.calculateRetryDelay(attempt);
          await this.delay(delay);
          this.stateMachine.transition('AUTHENTICATE');
        } else {
          break;
        }
      }
    }
    
    this.stateMachine.transition('AUTHENTICATE_FAILURE');
    return { 
      success: false, 
      error: lastError || 'Login failed after maximum retries',
      retryAfter: this.stateMachine.getRetryDelay()
    };
  }

  private async performLogin(email: string, password: string): Promise<User> {
    const response = await fetch(`${this.config.directusUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Login failed with status ${response.status}`);
    }

    const data = await response.json();
    return {
      id: data.data.user.id,
      email: data.data.user.email,
      firstName: data.data.user.first_name,
      lastName: data.data.user.last_name,
      token: data.data.access_token,
      role: data.data.user.role || 'user',
      createdAt: data.data.user.date_created,
      userType: 'client', // Default user type
      isVerified: false,
    };
  }

  private async validateToken(token: string): Promise<User | null> {
    try {
      const response = await fetch(`${this.config.directusUrl}/users/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return null;
      }

      const userData = await response.json();
      return {
        id: userData.data.id,
        email: userData.data.email,
        firstName: userData.data.first_name,
        lastName: userData.data.last_name,
        token,
        role: userData.data.role || 'user',
        createdAt: userData.data.date_created,
        userType: 'client', // Default user type
        isVerified: false,
      };
    } catch (error) {
      logger.error('Token validation error:', error);
      return null;
    }
  }

  private calculateRetryDelay(attempt: number): number {
    return Math.min(
      this.config.retryDelayBase * Math.pow(2, attempt),
      30000 // Max 30 seconds
    );
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private scheduleTokenRefresh() {
    if (this.refreshTimeout) {
      clearTimeout(this.refreshTimeout);
    }
    
    // Refresh token every 50 minutes (tokens typically last 1 hour)
    this.refreshTimeout = setTimeout(() => {
      this.refreshToken().catch(error => {
        logger.error('Token refresh failed:', error);
        this.stateMachine.transition('REFRESH_FAILURE', { error: error.message });
      });
    }, 50 * 60 * 1000);
  }

  private getStoredToken(): string | null {
    try {
      return localStorage.getItem('strandly_auth_token');
    } catch {
      return null;
    }
  }

  private storeToken(token: string): void {
    try {
      localStorage.setItem('strandly_auth_token', token);
    } catch (error) {
      logger.error('Failed to store token:', error);
    }
  }

  private clearStoredToken(): void {
    try {
      localStorage.removeItem('strandly_auth_token');
    } catch (error) {
      logger.error('Failed to clear token:', error);
    }
  }

  private clearTimeouts(): void {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
    
    if (this.refreshTimeout) {
      clearTimeout(this.refreshTimeout);
      this.refreshTimeout = null;
    }
  }

  // Circuit breaker status
  isCircuitOpen(): boolean {
    const context = this.stateMachine.getContext();
    return context.circuitBreakerOpen;
  }

  // Get retry information
  getRetryInfo(): { canRetry: boolean; retryAfter: number; attemptsLeft: number } {
    const context = this.stateMachine.getContext();
    return {
      canRetry: this.stateMachine.shouldRetry(),
      retryAfter: this.stateMachine.getRetryDelay(),
      attemptsLeft: this.config.maxRetries - context.retryCount
    };
  }

  // Get state machine statistics
  getStats(): { transitionCount: number; stateHistory: AuthState[]; consecutiveFailures: number } {
    const context = this.stateMachine.getContext();
    return {
      transitionCount: context.retryCount, // Using retryCount as proxy for transitionCount
      stateHistory: this.stateMachine.getStateHistory(),
      consecutiveFailures: context.retryCount
    };
  }
}