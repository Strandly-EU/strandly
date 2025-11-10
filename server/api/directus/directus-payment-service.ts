/**
 * Directus Payment Service
 * Handles all Directus operations related to payments
 */

import { createDirectus, rest, createItem, updateItem, readItems } from '@directus/sdk';
import * as dotenv from 'dotenv';

dotenv.config();

// Initialize Directus client
const directusUrl = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const directusToken = process.env.DIRECTUS_ADMIN_TOKEN || '';

const directus = createDirectus(directusUrl)
  .with(rest());

/**
 * Create or get Stripe customer record in Directus
 */
export async function createOrGetDirectusCustomer(params: {
  userId: string;
  stripeCustomerId: string;
  email: string;
  name?: string;
  phone?: string;
}): Promise<any> {
  const { userId, stripeCustomerId, email, name, phone } = params;

  try {
    // Check if customer already exists
    const existing = await directus.request(
      readItems('stripe_customers', {
        filter: {
          user_id: { _eq: userId }
        },
        limit: 1
      })
    );

    if (existing && existing.length > 0) {
      return existing[0];
    }

    // Create new customer record
    const customer = await directus.request(
      createItem('stripe_customers', {
        user_id: userId,
        stripe_customer_id: stripeCustomerId,
        email,
        name,
        phone,
      })
    );

    console.log(`✅ Created Directus stripe_customer record: ${customer.id}`);
    return customer;
  } catch (error) {
    console.error('Error creating/getting Directus customer:', error);
    throw error;
  }
}

/**
 * Update booking with payment success
 */
export async function updateBookingPaymentSuccess(params: {
  bookingId: number;
  paymentIntentId: string;
  stripeCustomerId?: string;
  paymentMethodId?: string;
  amountPaid: number;
  currency: string;
}): Promise<void> {
  const {
    bookingId,
    paymentIntentId,
    stripeCustomerId,
    paymentMethodId,
    amountPaid,
    currency
  } = params;

  try {
    await directus.request(
      updateItem('bookings', bookingId, {
        payment_status: 'paid',
        payment_intent_id: paymentIntentId,
        stripe_customer_id: stripeCustomerId,
        payment_method_id: paymentMethodId,
        amount_paid: amountPaid / 100, // Convert from cents
        currency,
        status: 'confirmed', // Update booking status
      })
    );

    console.log(`✅ Updated booking ${bookingId} - payment succeeded`);
  } catch (error) {
    console.error(`Error updating booking ${bookingId}:`, error);
    throw error;
  }
}

/**
 * Update booking with payment failure
 */
export async function updateBookingPaymentFailed(params: {
  bookingId: number;
  paymentIntentId: string;
  errorMessage?: string;
}): Promise<void> {
  const { bookingId, paymentIntentId, errorMessage } = params;

  try {
    await directus.request(
      updateItem('bookings', bookingId, {
        payment_status: 'failed',
        payment_intent_id: paymentIntentId,
        notes: errorMessage ? `Payment failed: ${errorMessage}` : 'Payment failed',
      })
    );

    console.log(`✅ Updated booking ${bookingId} - payment failed`);
  } catch (error) {
    console.error(`Error updating booking ${bookingId}:`, error);
    throw error;
  }
}

/**
 * Update booking with refund
 */
export async function updateBookingRefund(params: {
  bookingId: number;
  refundAmount: number;
  refundReason?: string;
}): Promise<void> {
  const { bookingId, refundAmount, refundReason } = params;

  try {
    await directus.request(
      updateItem('bookings', bookingId, {
        payment_status: 'refunded',
        refund_amount: refundAmount / 100, // Convert from cents
        refund_reason: refundReason,
        refunded_at: new Date().toISOString(),
      })
    );

    console.log(`✅ Updated booking ${bookingId} - refunded €${refundAmount / 100}`);
  } catch (error) {
    console.error(`Error updating booking ${bookingId}:`, error);
    throw error;
  }
}

/**
 * Create transaction record
 */
export async function createTransaction(params: {
  bookingId: number;
  paymentIntentId: string;
  type: 'payment' | 'refund' | 'dispute';
  status: string;
  amount: number;
  currency: string;
  stripeEventId?: string;
  errorMessage?: string;
  metadata?: Record<string, any>;
}): Promise<any> {
  const {
    bookingId,
    paymentIntentId,
    type,
    status,
    amount,
    currency,
    stripeEventId,
    errorMessage,
    metadata
  } = params;

  try {
    const transaction = await directus.request(
      createItem('transactions', {
        booking_id: bookingId,
        payment_intent_id: paymentIntentId,
        type,
        status,
        amount: amount / 100, // Convert from cents to euros
        currency,
        stripe_event_id: stripeEventId,
        error_message: errorMessage,
        metadata,
      })
    );

    console.log(`✅ Created transaction record: ${transaction.id}`);
    return transaction;
  } catch (error) {
    console.error('Error creating transaction:', error);
    throw error;
  }
}

/**
 * Save payment method to Directus
 */
export async function savePaymentMethod(params: {
  stripeCustomerId: string;
  stripePaymentMethodId: string;
  type: string;
  cardBrand?: string;
  cardLast4?: string;
  cardExpMonth?: number;
  cardExpYear?: number;
  isDefault?: boolean;
  billingName?: string;
  billingEmail?: string;
}): Promise<any> {
  const {
    stripeCustomerId,
    stripePaymentMethodId,
    type,
    cardBrand,
    cardLast4,
    cardExpMonth,
    cardExpYear,
    isDefault = false,
    billingName,
    billingEmail,
  } = params;

  try {
    // Get the stripe_customers record ID
    const customers = await directus.request(
      readItems('stripe_customers', {
        filter: {
          stripe_customer_id: { _eq: stripeCustomerId }
        },
        limit: 1
      })
    );

    if (!customers || customers.length === 0) {
      throw new Error(`Stripe customer ${stripeCustomerId} not found in Directus`);
    }

    const customerRecordId = customers[0].id;

    // Create payment method record
    const paymentMethod = await directus.request(
      createItem('payment_methods', {
        stripe_customer_id: customerRecordId,
        stripe_payment_method_id: stripePaymentMethodId,
        type,
        card_brand: cardBrand,
        card_last4: cardLast4,
        card_exp_month: cardExpMonth,
        card_exp_year: cardExpYear,
        is_default: isDefault,
        billing_name: billingName,
        billing_email: billingEmail,
      })
    );

    console.log(`✅ Saved payment method: ${paymentMethod.id}`);
    return paymentMethod;
  } catch (error) {
    console.error('Error saving payment method:', error);
    throw error;
  }
}

/**
 * Get booking by ID
 */
export async function getBooking(bookingId: number): Promise<any> {
  try {
    const bookings = await directus.request(
      readItems('bookings', {
        filter: {
          id: { _eq: bookingId }
        },
        limit: 1
      })
    );

    if (!bookings || bookings.length === 0) {
      throw new Error(`Booking ${bookingId} not found`);
    }

    return bookings[0];
  } catch (error) {
    console.error(`Error getting booking ${bookingId}:`, error);
    throw error;
  }
}

/**
 * Get Stripe customer by user ID
 */
export async function getStripeCustomerByUserId(userId: string): Promise<any> {
  try {
    const customers = await directus.request(
      readItems('stripe_customers', {
        filter: {
          user_id: { _eq: userId }
        },
        limit: 1
      })
    );

    return customers && customers.length > 0 ? customers[0] : null;
  } catch (error) {
    console.error(`Error getting stripe customer for user ${userId}:`, error);
    return null;
  }
}

export { directus };
