import { logger } from '@/utils/logger';

// Enterprise-grade authentication state machine with circuit breaker and retry logic
import type { User } from '../types/user';

export type AuthState = 
  | 'idle'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'error'
  | 'refreshing'

export type AuthEvent = 
  | 'AUTHENTICATE'
  | 'AUTHENTICATE_SUCCESS'
  | 'AUTHENTICATE_FAILURE'
  | 'LOGOUT'
  | 'REFRESH'
  | 'REFRESH_SUCCESS'
  | 'REFRESH_FAILURE'
  | 'RESET'

export interface AuthContext {
  user: User | null
  error: string | null
  retryCount: number
  lastAttempt: number
  circuitBreakerOpen: boolean
}

export interface AuthMachineConfig {
  maxRetries: number
  retryDelay: number
  circuitBreakerThreshold: number
  circuitBreakerTimeout: number
}

export class AuthStateMachine {
  private state: AuthState = 'idle'
  private context: AuthContext = {
    user: null,
    error: null,
    retryCount: 0,
    lastAttempt: 0,
    circuitBreakerOpen: false
  }
  private config: AuthMachineConfig = {
    maxRetries: 3,
    retryDelay: 1000,
    circuitBreakerThreshold: 5,
    circuitBreakerTimeout: 30000
  }
  private listeners: Set<(state: AuthState, context: AuthContext) => void> = new Set()

  constructor(config?: Partial<AuthMachineConfig>) {
    if (config) {
      this.config = { ...this.config, ...config }
    }
  }

  public getState(): AuthState {
    return this.state
  }

  public getContext(): AuthContext {
    return { ...this.context }
  }

  public addListener(listener: (state: AuthState, context: AuthContext) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  public send(event: AuthEvent, payload?: any): void {
    const previousState = this.state
    const previousContext = { ...this.context }
    
    switch (this.state) {
      case 'idle':
        this.handleIdleState(event, payload)
        break
      case 'loading':
        this.handleLoadingState(event, payload)
        break
      case 'authenticated':
        this.handleAuthenticatedState(event, payload)
        break
      case 'unauthenticated':
        this.handleUnauthenticatedState(event, payload)
        break
      case 'error':
        this.handleErrorState(event, payload)
        break
      case 'refreshing':
        this.handleRefreshingState(event, payload)
        break
    }

    // Notify listeners if state or context changed
    if (this.state !== previousState || JSON.stringify(this.context) !== JSON.stringify(previousContext)) {
      this.notifyListeners()
    }
  }

  private handleIdleState(event: AuthEvent, _payload?: any): void {
    switch (event) {
      case 'AUTHENTICATE':
        this.transitionTo('loading')
        break
      case 'RESET':
        this.resetContext()
        break
    }
  }

  private handleLoadingState(event: AuthEvent, payload?: any): void {
    switch (event) {
      case 'AUTHENTICATE_SUCCESS':
        this.context.user = payload?.user || null
        this.context.error = null
        this.context.retryCount = 0
        this.transitionTo('authenticated')
        break
      case 'AUTHENTICATE_FAILURE':
        this.context.error = payload?.error || 'Authentication failed'
        this.context.retryCount++
        if (this.shouldRetry()) {
          this.scheduleRetry()
        } else {
          this.transitionTo('error')
        }
        break
      case 'RESET':
        this.resetContext()
        this.transitionTo('idle')
        break
    }
  }

  private handleAuthenticatedState(event: AuthEvent, payload?: any): void {
    switch (event) {
      case 'LOGOUT':
        this.context.user = null
        this.transitionTo('unauthenticated')
        break
      case 'REFRESH':
        this.transitionTo('refreshing')
        break
      case 'AUTHENTICATE_FAILURE':
        this.context.error = payload?.error || 'Authentication failed'
        this.transitionTo('error')
        break
      case 'RESET':
        this.resetContext()
        this.transitionTo('idle')
        break
    }
  }

  private handleUnauthenticatedState(event: AuthEvent, _payload?: any): void {
    switch (event) {
      case 'AUTHENTICATE':
        this.transitionTo('loading')
        break
      case 'RESET':
        this.resetContext()
        this.transitionTo('idle')
        break
    }
  }

  private handleErrorState(event: AuthEvent, _payload?: any): void {
    switch (event) {
      case 'AUTHENTICATE':
        if (!this.isCircuitBreakerOpen()) {
          this.transitionTo('loading')
        }
        break
      case 'RESET':
        this.resetContext()
        this.transitionTo('idle')
        break
    }
  }

  private handleRefreshingState(event: AuthEvent, payload?: any): void {
    switch (event) {
      case 'REFRESH_SUCCESS':
        this.context.user = payload?.user || this.context.user
        this.context.error = null
        this.transitionTo('authenticated')
        break
      case 'REFRESH_FAILURE':
        this.context.error = payload?.error || 'Refresh failed'
        this.transitionTo('error')
        break
      case 'RESET':
        this.resetContext()
        this.transitionTo('idle')
        break
    }
  }

  private transitionTo(newState: AuthState): void {
    this.state = newState
    this.context.lastAttempt = Date.now()
  }

  public shouldRetry(): boolean {
    return this.context.retryCount < this.config.maxRetries && !this.isCircuitBreakerOpen()
  }

  private isCircuitBreakerOpen(): boolean {
    if (!this.context.circuitBreakerOpen) {
      return false
    }
    
    const timeSinceLastAttempt = Date.now() - this.context.lastAttempt
    if (timeSinceLastAttempt > this.config.circuitBreakerTimeout) {
      this.context.circuitBreakerOpen = false
      this.context.retryCount = 0
      return false
    }
    
    return true
  }

  private scheduleRetry(): void {
    setTimeout(() => {
      this.send('AUTHENTICATE')
    }, this.config.retryDelay * Math.pow(2, this.context.retryCount - 1))
  }

  private resetContext(): void {
    this.context = {
      user: null,
      error: null,
      retryCount: 0,
      lastAttempt: 0,
      circuitBreakerOpen: false
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.state, this.getContext())
      } catch (error) {
        logger.error('Error in auth state machine listener:', error)
      }
    })
  }

  // Public methods for auth-service.ts
  public subscribe(listener: (state: AuthState, context: AuthContext) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  public transition(event: AuthEvent, payload?: any): void {
    this.send(event, payload)
  }

  public getError(): string | null {
    return this.context.error
  }

  public reset(): void {
    this.send('RESET')
  }


  public getRetryDelay(): number {
    return this.config.retryDelay * Math.pow(2, this.context.retryCount - 1)
  }

  public getStateHistory(): AuthState[] {
    return [this.state] // Simplified for now
  }
}

// Factory function for creating auth state machine instances
export function createAuthStateMachine(config?: Partial<AuthMachineConfig>): AuthStateMachine {
  return new AuthStateMachine(config)
}

// Default instance
export const authStateMachine = createAuthStateMachine()