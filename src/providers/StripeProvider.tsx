/**
 * Stripe Provider
 * Wraps the application with Stripe Elements context
 */

import React, { useEffect, useState } from 'react';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { stripeConfig, validateStripeConfig } from '@/lib/stripe/config';
import { logger } from '@/utils/logger';

interface StripeProviderProps {
  children: React.ReactNode;
}

/**
 * Stripe Provider Component
 * 
 * Initializes Stripe and provides Elements context to children
 * Validates configuration and handles initialization errors
 */
export const StripeProvider: React.FC<StripeProviderProps> = ({ children }) => {
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    // Validate Stripe configuration
    const validation = validateStripeConfig();
    
    if (!validation.valid) {
      const errorMessage = `Stripe configuration error: ${validation.errors.join(', ')}`;
      logger.error(errorMessage);
      setConfigError(errorMessage);
      return;
    }

    // Initialize Stripe
    try {
      const promise = loadStripe(stripeConfig.publishableKey, {
        locale: stripeConfig.locale,
      });
      
      setStripePromise(promise);
      logger.info('Stripe initialized successfully');
    } catch (error) {
      const errorMessage = 'Failed to initialize Stripe';
      logger.error(errorMessage, error);
      setConfigError(errorMessage);
    }
  }, []);

  // Show error if configuration is invalid
  if (configError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="max-w-md p-8 bg-background border border-destructive/30 rounded-lg shadow-elegant">
          <h2 className="text-xl font-display font-semibold text-foreground mb-2">
            Payment Configuration Error
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            {configError}
          </p>
          <p className="text-xs text-muted-foreground">
            Please contact support if this issue persists.
          </p>
        </div>
      </div>
    );
  }

  // Wait for Stripe to initialize
  if (!stripePromise) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#6B3F1D]/30 border-t-[#6B3F1D] rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Initializing payment system...</p>
        </div>
      </div>
    );
  }

  return (
    <Elements 
      stripe={stripePromise}
      options={{
        appearance: stripeConfig.appearance,
        locale: stripeConfig.locale,
      }}
    >
      {children}
    </Elements>
  );
};

/**
 * Conditional Stripe Provider
 * Only wraps children with Stripe context on payment-related pages
 * This optimizes performance by not loading Stripe on every page
 */
interface ConditionalStripeProviderProps {
  children: React.ReactNode;
  enabled?: boolean;
}

export const ConditionalStripeProvider: React.FC<ConditionalStripeProviderProps> = ({ 
  children, 
  enabled = false 
}) => {
  if (!enabled) {
    return <>{children}</>;
  }

  return <StripeProvider>{children}</StripeProvider>;
};
