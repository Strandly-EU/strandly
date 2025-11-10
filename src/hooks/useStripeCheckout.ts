/**
 * Stripe Checkout Hook
 * Handles Stripe payment processing with Elements
 */

import { useState, useCallback } from 'react';
import { useStripe, useElements } from '@stripe/react-stripe-js';
import { useToast } from '@/hooks/use-toast';
import { parsePaymentError } from './usePayment';
import type { PaymentFormState } from '@/types/payment';

interface UseStripeCheckoutOptions {
  onSuccess?: (paymentIntentId: string) => void;
  onError?: (error: Error) => void;
  returnUrl?: string;
}

export function useStripeCheckout(options: UseStripeCheckoutOptions = {}) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();

  const [state, setState] = useState<PaymentFormState>({
    isProcessing: false,
    error: null,
    success: false,
  });

  /**
   * Process payment with Stripe
   */
  const processPayment = useCallback(
    async (clientSecret: string) => {
      if (!stripe || !elements) {
        toast({
          variant: 'destructive',
          title: 'Payment System Error',
          description: 'Stripe is not loaded. Please refresh the page.',
        });
        return { error: new Error('Stripe not initialized') };
      }

      setState({
        isProcessing: true,
        error: null,
        success: false,
      });

      try {
        // Confirm payment with Stripe
        const { error: submitError } = await elements.submit();
        
        if (submitError) {
          throw submitError;
        }

        const { error, paymentIntent } = await stripe.confirmPayment({
          elements,
          clientSecret,
          confirmParams: {
            return_url: options.returnUrl || `${window.location.origin}/booking/success`,
          },
          redirect: 'if_required', // Handle 3D Secure inline
        });

        if (error) {
          const paymentError = parsePaymentError(error);
          
          setState({
            isProcessing: false,
            error: paymentError,
            success: false,
          });

          toast({
            variant: 'destructive',
            title: 'Payment Failed',
            description: paymentError.userMessage,
          });

          options.onError?.(new Error(paymentError.userMessage));
          
          return { error };
        }

        // Payment successful
        if (paymentIntent && paymentIntent.status === 'succeeded') {
          setState({
            isProcessing: false,
            error: null,
            success: true,
            paymentIntentId: paymentIntent.id,
          });

          toast({
            title: 'Payment Successful',
            description: 'Your booking has been confirmed!',
          });

          options.onSuccess?.(paymentIntent.id);
          
          return { paymentIntent };
        }

        // Payment requires additional action (3D Secure)
        if (paymentIntent && paymentIntent.status === 'requires_action') {
          toast({
            title: 'Additional Verification Required',
            description: 'Please complete the verification to proceed.',
          });
          // Stripe will handle the redirect/modal automatically
          return { paymentIntent };
        }

        // Unexpected status
        throw new Error(`Unexpected payment status: ${paymentIntent?.status}`);
      } catch (error: any) {
        const paymentError = parsePaymentError(error);
        
        setState({
          isProcessing: false,
          error: paymentError,
          success: false,
        });

        toast({
          variant: 'destructive',
          title: 'Payment Error',
          description: paymentError.userMessage,
        });

        options.onError?.(error);
        
        return { error };
      }
    },
    [stripe, elements, toast, options]
  );

  /**
   * Reset payment form state
   */
  const resetState = useCallback(() => {
    setState({
      isProcessing: false,
      error: null,
      success: false,
    });
  }, []);

  /**
   * Check if payment is ready
   */
  const isReady = !!stripe && !!elements;

  return {
    processPayment,
    resetState,
    isReady,
    ...state,
  };
}
