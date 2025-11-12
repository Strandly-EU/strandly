/**
 * Payment Hook
 * React Query hooks for payment operations
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/clerk-react';
import type {
  CreatePaymentIntentData,
  PaymentIntentResponse,
  ConfirmPaymentData,
  RefundRequestData,
  RefundResponse,
  PaymentError,
  PaymentDetails,
} from '@/types/payment';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Create payment intent
 */
export function useCreatePaymentIntent() {
  const { getToken } = useAuth();

  return useMutation({
    mutationFn: async (data: CreatePaymentIntentData): Promise<PaymentIntentResponse> => {
      const token = await getToken();

      const response = await fetch(`${API_BASE_URL}/api/payments/create-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create payment intent');
      }

      return response.json();
    },
    onError: (error: Error) => {
      console.error('Error creating payment intent:', error);
    },
  });
}

/**
 * Confirm payment
 */
export function useConfirmPayment() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: ConfirmPaymentData) => {
      const token = await getToken();

      const response = await fetch(`${API_BASE_URL}/api/payments/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to confirm payment');
      }

      return response.json();
    },
    onSuccess: (_data: PaymentIntentResponse, variables: ConfirmPaymentData) => {
      // Invalidate booking queries
      queryClient.invalidateQueries({ queryKey: ['booking', variables.bookingId] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

/**
 * Get payment status
 */
export function usePaymentStatus(paymentIntentId?: string) {
  const { getToken } = useAuth();

  return useQuery({
    queryKey: ['payment', paymentIntentId],
    queryFn: async (): Promise<PaymentDetails> => {
      if (!paymentIntentId) {
        throw new Error('Payment intent ID is required');
      }

      const token = await getToken();

      const response = await fetch(`${API_BASE_URL}/api/payments/${paymentIntentId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get payment status');
      }

      return response.json();
    },
    enabled: !!paymentIntentId,
    refetchInterval: (query: { state: { data?: PaymentDetails } }) => {
      // Poll every 2 seconds if payment is pending
      if (query.state.data && query.state.data.status === 'processing') {
        return 2000;
      }
      return false;
    },
  });
}

/**
 * Request refund
 */
export function useRefund() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RefundRequestData): Promise<RefundResponse> => {
      const token = await getToken();

      const response = await fetch(`${API_BASE_URL}/api/payments/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to process refund');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

/**
 * Parse payment error into user-friendly message
 */
export function parsePaymentError(error: any): PaymentError {
  const code = error.code || error.type;
  const message = error.message || 'An error occurred';

  let userMessage = 'Payment failed. Please try again.';
  let type: PaymentError['type'] = 'unknown_error';
  let retryable = true;

  switch (code) {
    case 'card_declined':
      type = 'card_declined';
      userMessage = 'Your card was declined. Please try a different payment method.';
      retryable = true;
      break;

    case 'insufficient_funds':
      type = 'insufficient_funds';
      userMessage = 'Insufficient funds. Please use a different card.';
      retryable = true;
      break;

    case 'expired_card':
      type = 'expired_card';
      userMessage = 'Your card has expired. Please use a different card.';
      retryable = true;
      break;

    case 'incorrect_cvc':
      type = 'incorrect_cvc';
      userMessage = 'Incorrect security code. Please check and try again.';
      retryable = true;
      break;

    case 'processing_error':
      type = 'processing_error';
      userMessage = 'An error occurred while processing your payment. Please try again.';
      retryable = true;
      break;

    case 'authentication_required':
    case 'card_error':
      type = 'authentication_required';
      userMessage = 'Additional authentication required. Please follow the prompts.';
      retryable = true;
      break;

    case 'rate_limit':
      type = 'rate_limit';
      userMessage = 'Too many requests. Please wait a moment and try again.';
      retryable = false;
      break;

    default:
      if (message.includes('network')) {
        type = 'network_error';
        userMessage = 'Network error. Please check your connection and try again.';
        retryable = true;
      }
  }

  return {
    type,
    message,
    code,
    declineCode: error.decline_code,
    param: error.param,
    retryable,
    userMessage,
  };
}
