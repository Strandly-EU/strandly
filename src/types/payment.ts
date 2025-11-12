/**
 * Payment-related TypeScript types
 */

import type { StripeElementLocale, Appearance as StripeAppearance, CustomFontSource } from '@stripe/stripe-js';

/**
 * Payment status enum
 */
export type PaymentStatus = 
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'refunded'
  | 'cancelled';

/**
 * Payment intent data for creating a new payment
 */
export interface CreatePaymentIntentData {
  bookingId: number;
  amount: number;
  currency?: string;
  metadata?: Record<string, string>;
  description?: string;
  customerId?: string;
  savePaymentMethod?: boolean;
}

/**
 * Payment intent response from backend
 */
export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
  status: string;
  customerId?: string;
}

/**
 * Payment confirmation data
 */
export interface ConfirmPaymentData {
  paymentIntentId: string;
  bookingId: number;
  paymentMethodId?: string;
}

/**
 * Payment method data
 */
export interface PaymentMethodData {
  id: string;
  type: string;
  card?: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
  };
  sepaDebit?: {
    last4: string;
    bankCode?: string;
    country?: string;
  };
  billingDetails?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: {
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
  };
  isDefault: boolean;
  createdAt: string;
}

/**
 * Saved payment method
 */
export interface SavedPaymentMethod {
  id: string;
  stripePaymentMethodId: string;
  type: 'card' | 'sepa_debit' | 'ideal';
  cardBrand?: string;
  cardLast4?: string;
  isDefault: boolean;
  createdAt: string;
}

/**
 * Payment details for transaction records
 */
export interface PaymentDetails {
  id: string;
  bookingId: number;
  stripePaymentIntentId: string;
  stripeCustomerId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: string;
  paymentMethodType?: string;
  metadata?: Record<string, any>;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Refund request data
 */
export interface RefundRequestData {
  paymentIntentId: string;
  amount?: number; // Partial refund amount (optional)
  reason?: string;
  metadata?: Record<string, string>;
}

/**
 * Refund response
 */
export interface RefundResponse {
  refundId: string;
  amount: number;
  status: string;
  reason?: string;
  createdAt: string;
}

/**
 * Transaction record
 */
export interface Transaction {
  id: string;
  paymentId: string;
  type: 'payment' | 'refund' | 'dispute';
  amount: number;
  status: string;
  stripeEventId?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

/**
 * Stripe customer data
 */
export interface StripeCustomerData {
  id: string;
  userId: string; // Clerk user ID
  stripeCustomerId: string;
  email: string;
  defaultPaymentMethod?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

/**
 * Checkout session data
 */
export interface CheckoutSessionData {
  bookingId: number;
  amount: number;
  currency: string;
  services: Array<{
    id: string;
    name: string;
    price: number;
    duration: number;
  }>;
  stylistId: number;
  stylistName: string;
  appointmentDate: string;
  appointmentTime: string;
  discountAmount?: number;
  promoCode?: string;
}

/**
 * Payment error types
 */
export type PaymentErrorType =
  | 'card_declined'
  | 'insufficient_funds'
  | 'expired_card'
  | 'incorrect_cvc'
  | 'processing_error'
  | 'authentication_required'
  | 'rate_limit'
  | 'network_error'
  | 'unknown_error';

/**
 * Payment error
 */
export interface PaymentError {
  type: PaymentErrorType;
  message: string;
  code?: string;
  declineCode?: string;
  param?: string;
  retryable: boolean;
  userMessage: string; // User-friendly error message
}

/**
 * Stripe Elements options
 */
export interface StripeElementsOptions {
  clientSecret?: string;
  appearance?: StripeAppearance;
  fonts?: CustomFontSource[];
  locale?: StripeElementLocale;
}

/**
 * Payment form state
 */
export interface PaymentFormState {
  isProcessing: boolean;
  error: PaymentError | null;
  success: boolean;
  paymentIntentId?: string;
}

/**
 * Webhook event types we handle
 */
export type StripeWebhookEvent =
  | 'payment_intent.succeeded'
  | 'payment_intent.payment_failed'
  | 'payment_intent.canceled'
  | 'charge.refunded'
  | 'charge.dispute.created'
  | 'customer.subscription.created'
  | 'customer.subscription.updated'
  | 'customer.subscription.deleted';

/**
 * Webhook event data
 */
export interface WebhookEventData {
  id: string;
  type: StripeWebhookEvent;
  data: {
    object: any;
  };
  created: number;
  livemode: boolean;
}
