// Enterprise-grade authentication state machine with circuit breaker and retry logic
import type { User } from '../types/user'; I  yeah\

export type AuthState = 
  | 'idle'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'error'
  | 'refreshing'
  | 'circuit_open'
  | 'circuit_half_open';

export type AuthEvent = 
  | 'INIT'
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'REFRESH_SUCCESS'
  | 'REFRESH_FAILED'
  | 'ERROR'
  | 'CIRCUIT_OPEN'
  | 'CIRCUIT_CLOSE'
  | 'CIRCUIT_HALF_OPEN'
  | 'RETRY'
  | 'MAX_RETRIES_EXCEEDED';

export interface AuthContext {
  user: User | null;
  error: string | null;
  retryCount: number;
  lastRefresh: number;
  circuitBreakerState: 'closed' | 'open' | 'half-open';
  consecutiveFailures: number;
  lastFailureTime: number;
  stateHistory: AuthState[];
  transitionCount: number;
  isTransitioning: boolean;
}

export class AuthStateMachine {
  private state: AuthState = 'idle';
  private context: AuthContext = {
    user: null,
    error: null,
    retryCount: 0,
    lastRefresh: 0,
    circuitBreakerState: 'closed',
    consecutiveFailures: 0,
    lastFailureTime: 0,
    stateHistory: ['idle'],
    transitionCount: 0,
    isTransitioning: false
  };
  private listeners: Set<(state: AuthState, context: AuthContext) => void> = new Set();
  
  // Circuit breaker configuration
  private readonly MAX_FAILURES = 5;
  private readonly CIRCUIT_TIMEOUT = 60000; // 1 minute
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_BASE = 1000; // 1 second base delay

  subscribe(listener: (state: AuthState, context: AuthContext) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(listener => listener(this.state, this.context));
  }

  transition(event: AuthEvent, payload?: any) {
    const prevState = this.state;
    this.context.isTransitioning = true;
    
    // Check circuit breaker before processing events
    if (this.shouldOpenCircuit()) {
      this.openCircuit();
      return;
    }
    
    if (this.shouldCloseCircuit()) {
      this.closeCircuit();
    }
    
    switch (this.state) {
      case 'idle':
        if (event === 'INIT') {
          this.setState('loading');
        }
        break;
        
      case 'loading':
        if (event === 'LOGIN_SUCCESS') {
          this.setState('authenticated');
          this.context.user = payload.user;
          this.context.error = null;
          this.context.retryCount = 0;
          this.context.consecutiveFailures = 0;
        } else if (event === 'LOGIN_FAILED') {
          this.handleFailure(payload.error);
        } else if (event === 'ERROR') {
          this.handleFailure(payload.error);
        }
        break;
        
      case 'authenticated':
        if (event === 'LOGOUT') {
          this.setState('unauthenticated');
          this.context.user = null;
          this.context.consecutiveFailures = 0;
        } else if (event === 'REFRESH_SUCCESS') {
          this.setState('authenticated');
          this.context.user = payload.user;
          this.context.lastRefresh = Date.now();
          this.context.consecutiveFailures = 0;
        } else if (event === 'REFRESH_FAILED') {
          this.handleFailure(payload.error);
        }
        break;
        
      case 'unauthenticated':
        if (event === 'INIT') {
          this.setState('loading');
        }
        break;
        
      case 'error':
        if (event === 'INIT') {
          this.setState('loading');
          this.context.retryCount++;
        } else if (event === 'RETRY') {
          this.setState('loading');
          this.context.retryCount++;
        } else if (event === 'MAX_RETRIES_EXCEEDED') {
          this.setState('circuit_open');
        }
        break;
        
      case 'circuit_open':
        if (event === 'CIRCUIT_HALF_OPEN') {
          this.setState('circuit_half_open');
        }
        break;
        
      case 'circuit_half_open':
        if (event === 'LOGIN_SUCCESS') {
          this.setState('authenticated');
          this.context.user = payload.user;
          this.context.error = null;
          this.context.consecutiveFailures = 0;
          this.context.circuitBreakerState = 'closed';
        } else if (event === 'LOGIN_FAILED') {
          this.setState('circuit_open');
          this.context.consecutiveFailures++;
        }
        break;
    }
    
    this.context.isTransitioning = false;
    if (prevState !== this.state) {
      this.notify();
    }
  }

  getState() {
    return { state: this.state, context: this.context };
  }

  // Circuit breaker methods
  private shouldOpenCircuit(): boolean {
    return this.context.consecutiveFailures >= this.MAX_FAILURES && 
           this.context.circuitBreakerState === 'closed';
  }

  private shouldCloseCircuit(): boolean {
    return this.context.circuitBreakerState === 'open' && 
           Date.now() - this.context.lastFailureTime > this.CIRCUIT_TIMEOUT;
  }

  private openCircuit() {
    this.context.circuitBreakerState = 'open';
    this.context.lastFailureTime = Date.now();
    this.setState('circuit_open');
  }

  private closeCircuit() {
    this.context.circuitBreakerState = 'half-open';
    this.setState('circuit_half_open');
  }

  private handleFailure(error: string) {
    this.context.consecutiveFailures++;
    this.context.lastFailureTime = Date.now();
    this.context.error = error;
    
    if (this.context.retryCount >= this.MAX_RETRIES) {
      this.setState('circuit_open');
    } else {
      this.setState('error');
    }
  }

  private setState(newState: AuthState) {
    this.state = newState;
    this.context.stateHistory.push(newState);
    this.context.transitionCount++;
    
    // Keep only last 10 states in history
    if (this.context.stateHistory.length > 10) {
      this.context.stateHistory = this.context.stateHistory.slice(-10);
    }
  }

  // Public utility methods
  canTransition(event: AuthEvent): boolean {
    // Define valid transitions for each state
    const validTransitions: Record<AuthState, AuthEvent[]> = {
      'idle': ['INIT'],
      'loading': ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'ERROR'],
      'authenticated': ['LOGOUT', 'REFRESH_SUCCESS', 'REFRESH_FAILED'],
      'unauthenticated': ['INIT'],
      'error': ['INIT', 'RETRY', 'MAX_RETRIES_EXCEEDED'],
      'refreshing': ['REFRESH_SUCCESS', 'REFRESH_FAILED'],
      'circuit_open': ['CIRCUIT_HALF_OPEN'],
      'circuit_half_open': ['LOGIN_SUCCESS', 'LOGIN_FAILED']
    };
    
    return validTransitions[this.state]?.includes(event) || false;
  }

  getStateHistory(): AuthState[] {
    return [...this.context.stateHistory];
  }

  getTransitionCount(): number {
    return this.context.transitionCount;
  }

  isTransitioning(): boolean {
    return this.context.isTransitioning;
  }

  getError(): string | null {
    return this.context.error;
  }

  reset() {
    this.state = 'idle';
    this.context = {
      user: null,
      error: null,
      retryCount: 0,
      lastRefresh: 0,
      circuitBreakerState: 'closed',
      consecutiveFailures: 0,
      lastFailureTime: 0,
      stateHistory: ['idle'],
      transitionCount: 0,
      isTransitioning: false
    };
    this.notify();
  }

  // Exponential backoff calculation
  getRetryDelay(): number {
    return Math.min(
      this.RETRY_DELAY_BASE * Math.pow(2, this.context.retryCount),
      30000 // Max 30 seconds
    );
  }

  // Check if we should retry
  shouldRetry(): boolean {
    return this.context.retryCount < this.MAX_RETRIES && 
           this.context.circuitBreakerState !== 'open';
  }
}

