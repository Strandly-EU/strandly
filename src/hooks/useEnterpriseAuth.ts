// Enterprise-grade authentication hook with circuit breaker and retry logic
import { useState, useEffect, useCallback, useMemo } from 'react';
import { AuthService, type AuthServiceConfig, type LoginCredentials, type AuthResult } from '../lib/auth-service';
import type { User } from '../types/user';

export interface UseEnterpriseAuthReturn {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  login: (credentials: LoginCredentials) => Promise<AuthResult>;
  logout: () => Promise<void>;
  initialize: () => Promise<AuthResult>;
  refreshToken: () => Promise<AuthResult>;
  
  // Circuit breaker info
  isCircuitOpen: boolean;
  canRetry: boolean;
  retryAfter: number;
  attemptsLeft: number;
  
  // Statistics
  stats: {
    transitionCount: number;
    stateHistory: string[];
    consecutiveFailures: number;
  };
  
  // Utility methods
  reset: () => void;
  getCurrentState: () => string;
}

export function useEnterpriseAuth(config: AuthServiceConfig): UseEnterpriseAuthReturn {
  const [authService] = useState(() => new AuthService(config));
  const [state, setState] = useState(() => authService.getState());
  
  // Subscribe to state changes
  useEffect(() => {
    const unsubscribe = authService.subscribe((newState, context) => {
      setState({ state: newState, context });
    });
    
    return () => {
      unsubscribe();
    };
  }, [authService]);
  
  // Memoized values
  const user = useMemo(() => state.context.user, [state.context.user]);
  const isAuthenticated = useMemo(() => state.state === 'authenticated', [state.state]);
  const isLoading = useMemo(() => state.state === 'loading' || state.context.isTransitioning, [state.state, state.context.isTransitioning]);
  const error = useMemo(() => state.context.error, [state.context.error]);
  
  // Actions
  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthResult> => {
    return authService.login(credentials);
  }, [authService]);
  
  const logout = useCallback(async (): Promise<void> => {
    return authService.logout();
  }, [authService]);
  
  const initialize = useCallback(async (): Promise<AuthResult> => {
    return authService.initialize();
  }, [authService]);
  
  const refreshToken = useCallback(async (): Promise<AuthResult> => {
    return authService.refreshToken();
  }, [authService]);
  
  const reset = useCallback(() => {
    authService.reset();
  }, [authService]);
  
  const getCurrentState = useCallback(() => {
    return state.state;
  }, [state.state]);
  
  // Circuit breaker info
  const isCircuitOpen = useMemo(() => authService.isCircuitOpen(), [authService]);
  const retryInfo = useMemo(() => authService.getRetryInfo(), [authService]);
  const stats = useMemo(() => authService.getStats(), [authService]);
  
  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
    initialize,
    refreshToken,
    reset,
    getCurrentState,
    isCircuitOpen,
    canRetry: retryInfo.canRetry,
    retryAfter: retryInfo.retryAfter,
    attemptsLeft: retryInfo.attemptsLeft,
    stats
  };
}