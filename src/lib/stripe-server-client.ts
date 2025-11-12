/**
 * Stripe Server Client
 * Client for communicating with the Stripe payment server
 * SOC2 & GDPR Compliant
 */

import { logger } from '@/utils/logger';

// Ensure URL doesn't have trailing slash
const getStripeServerUrl = () => {
  const url = import.meta.env.VITE_STRIPE_SERVER_URL || 'https://stripe-server.sliplane.app';
  return url.replace(/\/+$/, ''); // Remove trailing slashes
};

const STRIPE_SERVER_URL = getStripeServerUrl();

export interface CreatePaymentIntentRequest {
  bookingId: number;
  amount: number;
  currency?: string;
  customerId?: string;
  customerEmail?: string;
  customerName?: string;
  metadata?: Record<string, string>;
  description?: string;
  savePaymentMethod?: boolean;
  userId?: string;
}

export interface CreatePaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: string;
  currency: string;
  status: string;
  customerId?: string;
  requestId: string;
}

export interface PaymentStatusResponse {
  id: string;
  status: string;
  amount: string;
  currency: string;
  paymentMethod?: string;
  created: number;
  metadata: Record<string, string>;
}

export interface CreateRefundRequest {
  paymentIntentId: string;
  amount?: number;
  reason?: string;
  metadata?: Record<string, string>;
}

export interface CreateRefundResponse {
  refundId: string;
  status: string;
  amount: string;
  currency: string;
  reason?: string;
  created: number;
}

/**
 * Create a payment intent for a booking
 */
export async function createPaymentIntent(
  request: CreatePaymentIntentRequest,
  authToken: string
): Promise<CreatePaymentIntentResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/payments/create-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create payment intent');
    }

    const data: CreatePaymentIntentResponse = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to create payment intent', error);
    throw error;
  }
}

/**
 * Get payment status
 */
export async function getPaymentStatus(
  paymentIntentId: string,
  authToken: string
): Promise<PaymentStatusResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/payments/${paymentIntentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get payment status');
    }

    const data: PaymentStatusResponse = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to get payment status', error);
    throw error;
  }
}

/**
 * Create a refund
 */
export async function createRefund(
  request: CreateRefundRequest,
  authToken: string
): Promise<CreateRefundResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/payments/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create refund');
    }

    const data: CreateRefundResponse = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to create refund', error);
    throw error;
  }
}

/**
 * Confirm payment (for manual confirmation if needed)
 */
export async function confirmPayment(
  paymentIntentId: string,
  bookingId: number,
  authToken: string
): Promise<{ success: boolean; paymentIntent: any }> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/payments/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        paymentIntentId,
        bookingId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to confirm payment');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to confirm payment', error);
    throw error;
  }
}

