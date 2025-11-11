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
      // Don't show error if Stripe key is missing - just skip initialization
      // Stripe is only needed on payment pages
      logger.warn('Stripe not configured:', validation.errors.join(', '));
      logger.info('Stripe will be initialized when publishable key is available');
      return;
    }

    // Initialize Stripe
    try {
      if (!stripeConfig.publishableKey || stripeConfig.publishableKey.trim() === '') {
        logger.warn('Stripe publishable key is empty, skipping initialization');
        return;
      }

      const promise = loadStripe(stripeConfig.publishableKey, {
        locale: stripeConfig.locale,
      });
      
      setStripePromise(promise);
      logger.info('Stripe initialized successfully');
    } catch (error) {
      const errorMessage = 'Failed to initialize Stripe';
      logger.error(errorMessage, error);
      // Don't set error state - allow app to continue without Stripe
      // Stripe is only needed on payment pages
    }
  }, []);

  // If Stripe is not configured, just render children without Stripe context
  // This allows the app to work even if Stripe keys are missing
  if (!stripeConfig.publishableKey || stripeConfig.publishableKey.trim() === '') {
    logger.debug('Stripe not configured, rendering children without Stripe context');
    return <>{children}</>;
  }

  // Show error if configuration is invalid (only if key exists but is invalid)
  if (configError) {
    logger.warn('Stripe configuration error, rendering children anyway:', configError);
    return <>{children}</>;
  }

  // Wait for Stripe to initialize (but don't block if it fails)
  if (!stripePromise) {
    // Return children without Stripe context if initialization hasn't started
    // Stripe will be initialized when needed
    return <>{children}</>;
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
