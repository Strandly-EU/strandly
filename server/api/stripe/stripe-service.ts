/**
 * Stripe Service
 * Core Stripe functionality including customer and payment intent management
 */

import Stripe from 'stripe';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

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
    console.log(`✅ Found existing Stripe customer: ${customer.id}`);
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

  console.log(`✅ Created new Stripe customer: ${customer.id}`);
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
}): Promise<Stripe.PaymentIntent> {
  const {
    amount,
    currency = 'eur',
    customerId,
    metadata = {},
    description,
    bookingId,
    savePaymentMethod = false,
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

  const paymentIntent = await stripe.paymentIntents.create(
    paymentIntentParams,
    {
      idempotencyKey: bookingId ? `booking_${bookingId}` : undefined,
    }
  );

  console.log(`✅ Created payment intent: ${paymentIntent.id}`);
  return paymentIntent;
}

/**
 * Retrieve a payment intent
 */
export async function getPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
  return await stripe.paymentIntents.retrieve(paymentIntentId);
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

  console.log(`✅ Created refund: ${refund.id}`);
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
export async function getCustomer(customerId: string): Promise<Stripe.Customer> {
  return await stripe.customers.retrieve(customerId) as Stripe.Customer;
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
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  secret: string
): Stripe.Event {
  return stripe.webhooks.constructEvent(payload, signature, secret);
}

/**
 * Calculate application fee amount (for future Connect integration)
 */
export function calculateApplicationFee(amount: number, feePercentage: number = 15): number {
  return Math.round(amount * (feePercentage / 100));
}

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
  } catch (error) {
    console.error('Webhook signature validation failed:', error);
    return false;
  }
}

export { stripe };
