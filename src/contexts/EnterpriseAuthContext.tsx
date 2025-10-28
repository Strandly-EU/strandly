import { logger } from '@/utils/logger';

// Enterprise-grade authentication context with circuit breaker and retry logic
import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useEnterpriseAuth, type UseEnterpriseAuthReturn } from '../hooks/useEnterpriseAuth';
import { useToastSimple } from '../hooks/use-toast-simple';

// Configuration for the enterprise auth service
const AUTH_CONFIG = {
  directusUrl: import.meta.env.VITE_DIRECTUS_URL || '/api',
  clerkPublishableKey: import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '',
  maxRetries: 3,
  retryDelayBase: 1000,
  circuitBreakerThreshold: 5,
  circuitBreakerTimeout: 60000, // 1 minute
};

export interface EnterpriseAuthContextType extends UseEnterpriseAuthReturn {
  // Additional context-specific methods
  showRetryDialog: boolean;
  dismissRetryDialog: () => void;
  retryLogin: () => Promise<void>;
  getHealthStatus: () => {
    isHealthy: boolean;
    circuitBreakerStatus: string;
    lastError: string | null;
    retryInfo: {
      canRetry: boolean;
      attemptsLeft: number;
      retryAfter: number;
    };
  };
}

const EnterpriseAuthContext = createContext<EnterpriseAuthContextType | undefined>(undefined);

export const useEnterpriseAuthContext = () => {
  const context = useContext(EnterpriseAuthContext);
  if (context === undefined) {
    throw new Error('useEnterpriseAuthContext must be used within an EnterpriseAuthProvider');
  }
  return context;
};

interface EnterpriseAuthProviderProps {
  children: ReactNode;
}

export const EnterpriseAuthProvider: React.FC<EnterpriseAuthProviderProps> = ({ children }) => {
  const auth = useEnterpriseAuth(AUTH_CONFIG);
  const toast = useToastSimple();
  const [showRetryDialog, setShowRetryDialog] = useState(false);
  const [lastCredentials, setLastCredentials] = useState<{ email: string; password: string } | null>(null);

  // Enhanced login with retry dialog
  const loginWithRetry = async (credentials: { email: string; password: string }) => {
    setLastCredentials(credentials);
    const result = await auth.login(credentials);
    
    if (!result.success) {
      if (auth.canRetry && auth.attemptsLeft > 0) {
        setShowRetryDialog(true);
      } else {
        toast.showError('Login Failed', result.error || 'Unable to log in');
      }
    } else {
      setShowRetryDialog(false);
      toast.showSuccess('Welcome back!');
    }
    
    return result;
  };

  // Retry login with stored credentials
  const retryLogin = async () => {
    if (!lastCredentials) return;
    
    setShowRetryDialog(false);
    const result = await auth.login(lastCredentials);
    
    if (!result.success) {
      if (auth.canRetry && auth.attemptsLeft > 0) {
        setShowRetryDialog(true);
      } else {
        toast.showError('Login Failed', result.error || 'Unable to log in after retries');
      }
    } else {
      toast.showSuccess('Login successful!');
    }
  };

  // Dismiss retry dialog
  const dismissRetryDialog = () => {
    setShowRetryDialog(false);
    setLastCredentials(null);
  };

  // Get comprehensive health status
  const getHealthStatus = () => {
    const { isCircuitOpen, canRetry, retryAfter, attemptsLeft, error } = auth;
    
    return {
      isHealthy: !isCircuitOpen && !error,
      circuitBreakerStatus: isCircuitOpen ? 'OPEN' : 'CLOSED',
      lastError: error,
      retryInfo: {
        canRetry,
        attemptsLeft,
        retryAfter,
      },
    };
  };

  // Auto-initialize on mount
  useEffect(() => {
    auth.initialize().catch(error => {
      logger.error('Auth initialization failed:', error);
    });
  }, []);

  // Show circuit breaker warnings
  useEffect(() => {
    if (auth.isCircuitOpen) {
      toast.showError(
        'Service Temporarily Unavailable',
        'Our authentication service is experiencing issues. Please try again later.'
      );
    }
  }, [auth.isCircuitOpen, toast]);

  // Show retry opportunities
  useEffect(() => {
    if (auth.canRetry && auth.attemptsLeft > 0 && auth.error) {
      const retryAfter = Math.ceil(auth.retryAfter / 1000);
      toast.showError(
        'Connection Issue',
        `Retrying in ${retryAfter} seconds... (${auth.attemptsLeft} attempts left)`
      );
    }
  }, [auth.canRetry, auth.attemptsLeft, auth.retryAfter, auth.error, toast]);

  const contextValue: EnterpriseAuthContextType = {
    ...auth,
    login: loginWithRetry,
    showRetryDialog,
    dismissRetryDialog,
    retryLogin,
    getHealthStatus,
  };

  return (
    <EnterpriseAuthContext.Provider value={contextValue}>
      {children}
      {/* Retry Dialog Component */}
      {showRetryDialog && (
        <RetryDialog
          isOpen={showRetryDialog}
          onRetry={retryLogin}
          onDismiss={dismissRetryDialog}
          attemptsLeft={auth.attemptsLeft}
          retryAfter={auth.retryAfter}
        />
      )}
    </EnterpriseAuthContext.Provider>
  );
};

// Retry Dialog Component
interface RetryDialogProps {
  isOpen: boolean;
  onRetry: () => void;
  onDismiss: () => void;
  attemptsLeft: number;
  retryAfter: number;
}

const RetryDialog: React.FC<RetryDialogProps> = ({
  isOpen,
  onRetry,
  onDismiss,
  attemptsLeft,
  retryAfter,
}) => {
  const [countdown, setCountdown] = useState(Math.ceil(retryAfter / 1000));

  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-background rounded-lg p-6 max-w-md w-full mx-4 shadow-elegant">
        <h3 className="text-xl font-display font-semibold text-foreground mb-4">
          Connection Issue
        </h3>
        <p className="text-foreground mb-4">
          We're having trouble connecting to our servers. Would you like to try again?
        </p>
        <div className="space-y-2 mb-6">
          <p className="text-sm text-foreground/70">
            Attempts remaining: <span className="font-semibold">{attemptsLeft}</span>
          </p>
          {countdown > 0 && (
            <p className="text-sm text-foreground/70">
              Retry available in: <span className="font-semibold">{countdown}s</span>
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <button
            onClick={onRetry}
            disabled={countdown > 0}
            className="flex-1 bg-strandly-brown text-white px-4 py-2 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-strandly-brown/90 transition-colors"
          >
            {countdown > 0 ? `Retry in ${countdown}s` : 'Try Again'}
          </button>
          <button
            onClick={onDismiss}
            className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg font-medium hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
