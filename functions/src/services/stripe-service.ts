/**
 * Stripe Service
 * Core Stripe functionality including customer and payment intent management
 */

import Stripe from 'stripe';
import * as dotenv from 'dotenv';
import { logger, logError } from '../utils/logger.js';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

// Hash function for anonymizing IDs in logs
function hashId(id: string): string {
  return crypto.createHash('sha256').update(id).digest('hex').substring(0, 16);
}

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-10-29.clover',
  typescript: true,
});

/**
 * Get Stripe instance
 */
export function getStripeInstance(): Stripe {
  return stripe;
}

/**
 * Create or retrieve Stripe customer
 */
export async function createOrGetCustomer(params: {
  userId: string;
  email: string;
  name?: string;
  phone?: string;
  metadata?: Record<string, string>;
}): Promise<Stripe.Customer> {
  const { userId, email, name, phone, metadata = {} } = params;

  // Check if customer already exists
  const existingCustomers = await stripe.customers.list({
    email,
    limit: 1,
  });

  if (existingCustomers.data.length > 0) {
    const customer = existingCustomers.data[0];
    logger.info('Existing Stripe customer found', {
      customerId: hashId(customer.id),
      userId: hashId(userId),
    });
    return customer;
  }

  // Create new customer
  const customer = await stripe.customers.create({
    email,
    name,
    phone,
    metadata: {
      userId,
      ...metadata,
    },
    description: `Strandly customer for user ${userId}`,
  });

  logger.info('New Stripe customer created', {
    customerId: hashId(customer.id),
    userId: hashId(userId),
  });
  return customer;
}

/**
 * Create a payment intent
 */
export async function createPaymentIntent(params: {
  amount: number;
  currency?: string;
  customerId?: string;
  metadata?: Record<string, string>;
  description?: string;
  bookingId?: string;
  savePaymentMethod?: boolean;
  transferData?: { destination: string };
  applicationFeeAmount?: number;
}): Promise<Stripe.PaymentIntent> {
  const {
    amount,
    currency = 'eur',
    customerId,
    metadata = {},
    description,
    bookingId,
    savePaymentMethod = false,
    transferData,
    applicationFeeAmount,
  } = params;

  const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
    amount: Math.round(amount), // Ensure it's an integer
    currency: currency.toLowerCase(),
    automatic_payment_methods: {
      enabled: true,
    },
    metadata: {
      ...metadata,
      ...(bookingId && { bookingId }),
    },
    description: description || 'Strandly booking payment',
  };

  // Add customer if provided
  if (customerId) {
    paymentIntentParams.customer = customerId;

    // Setup future usage if requested
    if (savePaymentMethod) {
      paymentIntentParams.setup_future_usage = 'off_session';
    }
  }

  // Add Connect transfer data if provided
  if (transferData) {
    paymentIntentParams.transfer_data = transferData;
  }

  // Add application fee if provided
  if (applicationFeeAmount !== undefined) {
    paymentIntentParams.application_fee_amount = Math.round(applicationFeeAmount);
  }

  const paymentIntent = await stripe.paymentIntents.create(
    paymentIntentParams,
    {
      idempotencyKey: bookingId ? `booking_${bookingId}` : undefined,
    }
  );

  logger.info('Payment intent created', {
    paymentIntentId: hashId(paymentIntent.id),
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
    bookingId: bookingId ? hashId(bookingId) : undefined,
  });
  return paymentIntent;
}

/**
 * Retrieve a payment intent
 */
export async function getPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
  return await stripe.paymentIntents.retrieve(paymentIntentId);
}

/**
 * Retrieve a charge
 */
export async function getCharge(chargeId: string): Promise<Stripe.Charge> {
  return await stripe.charges.retrieve(chargeId);
}

/**
 * Confirm a payment intent
 */
export async function confirmPaymentIntent(
  paymentIntentId: string,
  paymentMethodId?: string
): Promise<Stripe.PaymentIntent> {
  const params: Stripe.PaymentIntentConfirmParams = {};

  if (paymentMethodId) {
    params.payment_method = paymentMethodId;
  }

  return await stripe.paymentIntents.confirm(paymentIntentId, params);
}

/**
 * Cancel a payment intent
 */
export async function cancelPaymentIntent(
  paymentIntentId: string,
  cancellationReason?: Stripe.PaymentIntentCancelParams.CancellationReason
): Promise<Stripe.PaymentIntent> {
  return await stripe.paymentIntents.cancel(paymentIntentId, {
    cancellation_reason: cancellationReason,
  });
}

/**
 * Create a refund
 */
export async function createRefund(params: {
  paymentIntentId: string;
  amount?: number; // Partial refund amount (optional)
  reason?: Stripe.RefundCreateParams.Reason;
  metadata?: Record<string, string>;
}): Promise<Stripe.Refund> {
  const { paymentIntentId, amount, reason, metadata = {} } = params;

  const refundParams: Stripe.RefundCreateParams = {
    payment_intent: paymentIntentId,
    metadata,
  };

  if (amount) {
    refundParams.amount = Math.round(amount);
  }

  if (reason) {
    refundParams.reason = reason;
  }

  const refund = await stripe.refunds.create(refundParams);

  logger.info('Refund created', {
    refundId: hashId(refund.id),
    paymentIntentId: hashId(paymentIntentId),
    amount: refund.amount,
    currency: refund.currency,
  });
  return refund;
}

/**
 * List customer payment methods
 */
export async function listCustomerPaymentMethods(
  customerId: string,
  type: Stripe.PaymentMethodListParams.Type = 'card'
): Promise<Stripe.PaymentMethod[]> {
  const paymentMethods = await stripe.customers.listPaymentMethods(customerId, {
    type,
  });

  return paymentMethods.data;
}

/**
 * Attach payment method to customer
 */
export async function attachPaymentMethod(
  paymentMethodId: string,
  customerId: string
): Promise<Stripe.PaymentMethod> {
  return await stripe.paymentMethods.attach(paymentMethodId, {
    customer: customerId,
  });
}

/**
 * Detach payment method from customer
 */
export async function detachPaymentMethod(
  paymentMethodId: string
): Promise<Stripe.PaymentMethod> {
  return await stripe.paymentMethods.detach(paymentMethodId);
}

/**
 * Set default payment method for customer
 */
export async function setDefaultPaymentMethod(
  customerId: string,
  paymentMethodId: string
): Promise<Stripe.Customer> {
  return await stripe.customers.update(customerId, {
    invoice_settings: {
      default_payment_method: paymentMethodId,
    },
  });
}

/**
 * Retrieve customer
 */
export async function getCustomer(customerId: string): Promise<Stripe.Customer | Stripe.DeletedCustomer> {
  return await stripe.customers.retrieve(customerId);
}

/**
 * Update customer
 */
export async function updateCustomer(
  customerId: string,
  params: Stripe.CustomerUpdateParams
): Promise<Stripe.Customer> {
  return await stripe.customers.update(customerId, params);
}

/**
 * Construct webhook event from request
 * Based on latest Stripe Node.js documentation
 * 
 * @param payload - Raw request body (string or Buffer)
 * @param signature - Stripe-Signature header value
 * @param secret - Webhook signing secret (whsec_...)
 * @param tolerance - Maximum age of the webhook event in seconds (default: 300)
 * @returns Stripe.Event object
 * @throws Stripe.errors.StripeSignatureVerificationError if signature is invalid
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  secret: string,
  tolerance: number = 300 // Default 300 seconds (5 minutes) for clock skew tolerance
): Stripe.Event {
  return stripe.webhooks.constructEvent(payload, signature, secret, tolerance);
}

/**
 * Calculate application fee amount (for future Connect integration)
 * Note: Commission is now handled in stripe-connect-service.ts (10%)
 */
export function calculateApplicationFee(amount: number, feePercentage: number = 15): number {
  return Math.round(amount * (feePercentage / 100));
}

/**
 * Commission percentage constant (10%)
 * Used for Connect marketplace payments
 */
export const COMMISSION_PERCENTAGE = parseFloat(process.env.STRIPE_COMMISSION_PERCENTAGE || '10');

/**
 * Format amount for display (convert from cents to euros)
 */
export function formatAmountForDisplay(amount: number, currency = 'eur'): number {
  // Zero decimal currencies
  const zeroDecimalCurrencies = ['jpy', 'krw', 'clp', 'vnd'];

  if (zeroDecimalCurrencies.includes(currency.toLowerCase())) {
    return amount;
  }

  return amount / 100;
}

/**
 * Format amount for Stripe (convert euros to cents)
 */
export function formatAmountForStripe(amount: number, currency = 'eur'): number {
  const zeroDecimalCurrencies = ['jpy', 'krw', 'clp', 'vnd'];

  if (zeroDecimalCurrencies.includes(currency.toLowerCase())) {
    return Math.round(amount);
  }

  return Math.round(amount * 100);
}

/**
 * Validate webhook signature (without constructing event)
 */
export function validateWebhookSignature(
  payload: string | Buffer,
  signature: string,
  secret: string
): boolean {
  try {
    stripe.webhooks.constructEvent(payload, signature, secret);
    return true;
  } catch (error: any) {
    logError(error as Error, { action: 'validateWebhookSignature' });
    return false;
  }
}

export { stripe };

