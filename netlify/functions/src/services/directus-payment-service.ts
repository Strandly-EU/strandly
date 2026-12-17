/**
 * Directus Payment Service
 * Handles all Directus operations related to payments
 */

import { createDirectus, rest, staticToken, createItem, updateItem, readItems } from '@directus/sdk';
import * as dotenv from 'dotenv';
import { logger, logError } from '../utils/logger.js';
import crypto from 'crypto';
import { 
  sendPaymentConfirmationEmail, 
  sendStylistNotificationEmail 
} from './email-service.js';

dotenv.config();

// Hash function for anonymizing IDs in logs
function hashId(id: string | number): string {
  return crypto.createHash('sha256').update(String(id)).digest('hex').substring(0, 16);
}

// Initialize Directus client
const directusUrl = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const directusToken = process.env.DIRECTUS_ADMIN_TOKEN || '';

const directus = createDirectus(directusUrl)
  .with(rest())
  .with(staticToken(directusToken));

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

    logger.info('Directus customer record created', {
      customerRecordId: hashId(customer.id),
      stripeCustomerId: hashId(stripeCustomerId),
    });
    return customer;
  } catch (error: any) {
    logError(error as Error, { action: 'createOrGetDirectusCustomer' });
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
  receiptUrl?: string;
}): Promise<void> {
  const {
    bookingId,
    paymentIntentId,
    stripeCustomerId,
    paymentMethodId,
    amountPaid,
    currency,
    receiptUrl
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
        receipt_url: receiptUrl,
      })
    );

    logger.info('Booking payment updated - succeeded', {
      bookingId: hashId(bookingId),
      paymentIntentId: hashId(paymentIntentId),
      amount: amountPaid / 100,
      currency,
    });

    // Fetch full booking details to get emails and names for notification
    try {
      const fullBooking = await getBooking(bookingId);
      const client = fullBooking.client;
      // Handle both 'stylist' and 'stylist_id' keys due to potential naming inconsistencies in schema
      const stylistProfile = fullBooking.stylist_id || fullBooking.stylist;
      const services = Array.isArray(fullBooking.services) 
        ? fullBooking.services.map((s: any) => s.name || (s.service?.name)) 
        : [];

      if (client && client.email) {
        await sendPaymentConfirmationEmail({
          customerEmail: client.email,
          customerName: `${client.first_name || ''} ${client.last_name || ''}`.trim() || 'Client',
          bookingId: bookingId,
          amount: amountPaid,
          currency: currency,
          services: services,
          bookingDate: fullBooking.appointment_date,
          stylistName: stylistProfile?.business_name || stylistProfile?.stylist_name || 'Stylist',
        });
      }

      const stylistUser = stylistProfile?.user;
      if (stylistUser && (stylistUser.email || stylistProfile.email)) {
        await sendStylistNotificationEmail({
          stylistEmail: stylistUser.email || stylistProfile.email,
          stylistName: stylistProfile?.business_name || stylistProfile?.stylist_name || 'Stylist',
          bookingId: bookingId,
          customerName: `${client.first_name || ''} ${client.last_name || ''}`.trim() || 'Client',
          services: services,
          amount: amountPaid,
          currency: currency,
          bookingDate: fullBooking.appointment_date,
        });
      }

      // TODO: Implement push notifications for Client & Stylist
      logger.info('TODO: Send push notifications to Client/Stylist via Firebase/OneSignal', {
        bookingId: hashId(bookingId),
        clientId: hashId(client?.id),
        stylistId: hashId(stylistProfile?.id),
      });

    } catch (notifyErr) {
      logger.error(`Failed to send notifications for booking ${bookingId}: ${notifyErr}`);
      // Don't throw, we want the payment update to succeed even if email fails
    }
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateBookingPaymentSuccess',
      bookingId: hashId(bookingId),
    });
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

    logger.info('Booking payment updated - failed', {
      bookingId: hashId(bookingId),
      paymentIntentId: hashId(paymentIntentId),
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateBookingPaymentFailed',
      bookingId: hashId(bookingId),
    });
    throw error;
  }
}

/**
 * Update booking with payment canceled
 */
export async function updateBookingPaymentCanceled(params: {
  bookingId: number;
  paymentIntentId: string;
}): Promise<void> {
  const { bookingId, paymentIntentId } = params;

  try {
    await directus.request(
      updateItem('bookings', bookingId, {
        payment_status: 'canceled',
        payment_intent_id: paymentIntentId,
        notes: 'Payment canceled',
      })
    );

    logger.info('Booking payment updated - canceled', {
      bookingId: hashId(bookingId),
      paymentIntentId: hashId(paymentIntentId),
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateBookingPaymentCanceled',
      bookingId: hashId(bookingId),
    });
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

    logger.info('Booking refund updated', {
      bookingId: hashId(bookingId),
      refundAmount: refundAmount / 100,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateBookingRefund',
      bookingId: hashId(bookingId),
    });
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

    logger.info('Transaction record created', {
      transactionId: hashId(transaction.id),
      bookingId: hashId(bookingId),
      type,
      status,
      amount: amount / 100,
      currency,
    });
    return transaction;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createTransaction',
      bookingId: hashId(bookingId),
    });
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

    logger.info('Payment method saved', {
      paymentMethodId: hashId(paymentMethod.id),
      type,
      cardLast4: cardLast4 ? `****${cardLast4}` : undefined,
    });
    return paymentMethod;
  } catch (error: any) {
    logError(error as Error, { action: 'savePaymentMethod' });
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
        limit: 1,
        fields: [
          '*', 
          'stylist.*', 
          'stylist.user.*', 
          'stylist_id.*', 
          'stylist_id.user.*', 
          'client.*', 
          'client.user.*', 
          'services.*', 
          'services.service.*'
        ]
      })
    );

    if (!bookings || bookings.length === 0) {
      throw new Error(`Booking ${bookingId} not found`);
    }

    return bookings[0];
  } catch (error: any) {
    logError(error as Error, {
      action: 'getBooking',
      bookingId: hashId(bookingId),
    });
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
  } catch (error: any) {
    logError(error as Error, {
      action: 'getStripeCustomerByUserId',
      userId: hashId(userId),
    });
    return null;
  }
}

/**
 * Create or get Stripe Connect account record in Directus
 */
export async function createConnectAccount(params: {
  stylistId: number;
  stripeAccountId: string;
  accountType: 'express' | 'standard';
  email?: string;
  country?: string;
  onboardingStatus?: 'pending' | 'in_progress' | 'completed' | 'failed';
  chargesEnabled?: boolean;
  payoutsEnabled?: boolean;
  detailsSubmitted?: boolean;
}): Promise<any> {
  const {
    stylistId,
    stripeAccountId,
    accountType,
    email,
    country,
    onboardingStatus = 'pending',
    chargesEnabled = false,
    payoutsEnabled = false,
    detailsSubmitted = false,
  } = params;

  try {
    // Check if account already exists
    const existing = await directus.request(
      readItems('stripe_connect_accounts', {
        filter: {
          stylist_id: { _eq: stylistId }
        },
        limit: 1
      })
    );

    if (existing && existing.length > 0) {
      return existing[0];
    }

    // Create new Connect account record
    const account = await directus.request(
      createItem('stripe_connect_accounts', {
        stylist_id: stylistId,
        stripe_account_id: stripeAccountId,
        account_type: accountType,
        email,
        country,
        onboarding_status: onboardingStatus,
        charges_enabled: chargesEnabled,
        payouts_enabled: payoutsEnabled,
        details_submitted: detailsSubmitted,
      })
    );

    logger.info('Directus Connect account record created', {
      accountId: hashId(account.id),
      stylistId: hashId(stylistId),
      accountType,
    });
    return account;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createConnectAccount',
      stylistId: hashId(stylistId),
    });
    throw error;
  }
}

/**
 * Update Connect account status
 */
export async function updateConnectAccountStatus(params: {
  stylistId: number;
  onboardingStatus?: 'pending' | 'in_progress' | 'completed' | 'failed';
  chargesEnabled?: boolean;
  payoutsEnabled?: boolean;
  detailsSubmitted?: boolean;
}): Promise<void> {
  const {
    stylistId,
    onboardingStatus,
    chargesEnabled,
    payoutsEnabled,
    detailsSubmitted,
  } = params;

  try {
    // Find the account
    const accounts = await directus.request(
      readItems('stripe_connect_accounts', {
        filter: {
          stylist_id: { _eq: stylistId }
        },
        limit: 1
      })
    );

    if (!accounts || accounts.length === 0) {
      throw new Error(`Connect account not found for stylist ${stylistId}`);
    }

    const accountId = accounts[0].id;

    const updateData: any = {};
    if (onboardingStatus !== undefined) updateData.onboarding_status = onboardingStatus;
    if (chargesEnabled !== undefined) updateData.charges_enabled = chargesEnabled;
    if (payoutsEnabled !== undefined) updateData.payouts_enabled = payoutsEnabled;
    if (detailsSubmitted !== undefined) updateData.details_submitted = detailsSubmitted;

    await directus.request(
      updateItem('stripe_connect_accounts', accountId, updateData)
    );

    logger.info('Connect account status updated', {
      stylistId: hashId(stylistId),
      onboardingStatus,
      chargesEnabled,
      payoutsEnabled,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateConnectAccountStatus',
      stylistId: hashId(stylistId),
    });
    throw error;
  }
}

/**
 * Get Connect account by stylist ID
 */
export async function getConnectAccountByStylistId(stylistId: number): Promise<any> {
  try {
    const accounts = await directus.request(
      readItems('stripe_connect_accounts', {
        filter: {
          stylist_id: { _eq: stylistId }
        },
        limit: 1
      })
    );

    return accounts && accounts.length > 0 ? accounts[0] : null;
  } catch (error: any) {
    logError(error as Error, {
      action: 'getConnectAccountByStylistId',
      stylistId: hashId(stylistId),
    });
    return null;
  }
}

/**
 * Update booking with payout information
 */
export async function updateBookingPayout(params: {
  bookingId: number;
  transferId: string;
  commissionAmount: number; // In cents
  stylistPayoutAmount: number; // In cents
  payoutStatus: 'pending' | 'processing' | 'completed' | 'failed';
}): Promise<void> {
  const {
    bookingId,
    transferId,
    commissionAmount,
    stylistPayoutAmount,
    payoutStatus,
  } = params;

  try {
    await directus.request(
      updateItem('bookings', bookingId, {
        stripe_transfer_id: transferId,
        commission_amount: commissionAmount / 100, // Convert from cents
        stylist_payout_amount: stylistPayoutAmount / 100, // Convert from cents
        payout_status: payoutStatus,
      })
    );

    logger.info('Booking payout information updated', {
      bookingId: hashId(bookingId),
      transferId: hashId(transferId),
      payoutStatus,
      commissionAmount: commissionAmount / 100,
      stylistPayoutAmount: stylistPayoutAmount / 100,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateBookingPayout',
      bookingId: hashId(bookingId),
    });
    throw error;
  }
}

/**
 * Create payout record
 */
export async function createPayoutRecord(params: {
  bookingId: number;
  stylistId: number;
  stripeTransferId: string;
  amount: number; // In cents
  commissionAmount: number; // In cents
  totalAmount: number; // In cents
  currency: string;
  status: 'pending' | 'processing' | 'paid' | 'failed' | 'canceled';
  transferType?: 'immediate' | 'scheduled';
  stripePayoutId?: string;
  metadata?: Record<string, any>;
}): Promise<any> {
  const {
    bookingId,
    stylistId,
    stripeTransferId,
    amount,
    commissionAmount,
    totalAmount,
    currency,
    status,
    transferType = 'immediate',
    stripePayoutId,
    metadata,
  } = params;

  try {
    const payout = await directus.request(
      createItem('payouts', {
        booking_id: bookingId,
        stylist_id: stylistId,
        stripe_transfer_id: stripeTransferId,
        amount: amount / 100, // Convert from cents
        commission_amount: commissionAmount / 100, // Convert from cents
        total_amount: totalAmount / 100, // Convert from cents
        currency,
        status,
        transfer_type: transferType,
        stripe_payout_id: stripePayoutId,
        metadata,
        ...(status === 'paid' && { transferred_at: new Date().toISOString() }),
      })
    );

    logger.info('Payout record created', {
      payoutId: hashId(payout.id),
      bookingId: hashId(bookingId),
      stylistId: hashId(stylistId),
      amount: amount / 100,
      status,
    });
    return payout;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createPayoutRecord',
      bookingId: hashId(bookingId),
    });
    throw error;
  }
}

/**
 * Update payout status
 */
export async function updatePayoutStatus(params: {
  payoutId: string;
  status: 'pending' | 'processing' | 'paid' | 'failed' | 'canceled';
  stripePayoutId?: string;
}): Promise<void> {
  const { payoutId, status, stripePayoutId } = params;

  try {
    const updateData: any = { status };
    if (stripePayoutId) updateData.stripe_payout_id = stripePayoutId;
    if (status === 'paid') updateData.transferred_at = new Date().toISOString();

    await directus.request(
      updateItem('payouts', payoutId, updateData)
    );

    logger.info('Payout status updated', {
      payoutId: hashId(payoutId),
      status,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'updatePayoutStatus',
      payoutId: hashId(payoutId),
    });
    throw error;
  }
}

/**
 * Handle proportional refund
 */
export async function handleProportionalRefund(params: {
  bookingId: number;
  refundAmount: number; // In cents
  originalTotalAmount: number; // In cents
}): Promise<{
  proportionalCommissionRefund: number;
  proportionalTransferReversal: number;
}> {
  const { bookingId, refundAmount, originalTotalAmount } = params;

  try {
    // Get booking to find original amounts
    const booking = await getBooking(bookingId);

    const originalCommission = booking.commission_amount ? Math.round(booking.commission_amount * 100) : 0;
    const originalStylistAmount = booking.stylist_payout_amount ? Math.round(booking.stylist_payout_amount * 100) : 0;

    // Calculate proportional refunds
    const refundPercentage = refundAmount / originalTotalAmount;
    const proportionalCommissionRefund = Math.round(originalCommission * refundPercentage);
    const proportionalTransferReversal = Math.round(originalStylistAmount * refundPercentage);

    // Update booking with refund information
    await directus.request(
      updateItem('bookings', bookingId, {
        refund_amount: refundAmount / 100, // Convert from cents
        payment_status: 'refunded',
        refunded_at: new Date().toISOString(),
      })
    );

    logger.info('Proportional refund calculated', {
      bookingId: hashId(bookingId),
      refundAmount: refundAmount / 100,
      commissionRefund: proportionalCommissionRefund / 100,
      transferReversal: proportionalTransferReversal / 100,
    });

    return {
      proportionalCommissionRefund,
      proportionalTransferReversal,
    };
  } catch (error: any) {
    logError(error as Error, {
      action: 'handleProportionalRefund',
      bookingId: hashId(bookingId),
    });
    throw error;
  }
}

/**
 * Get payouts for a stylist
 */
export async function getPayoutsByStylistId(params: {
  stylistId: number;
  limit?: number;
  offset?: number;
  status?: string;
}): Promise<any[]> {
  const { stylistId, limit = 50, offset = 0, status } = params;

  try {
    const filter: any = {
      stylist_id: { _eq: stylistId }
    };

    if (status) {
      filter.status = { _eq: status };
    }

    const payouts = await directus.request(
      readItems('payouts', {
        filter,
        limit,
        offset,
        sort: ['-date_created'],
      })
    );

    return payouts || [];
  } catch (error: any) {
    logError(error as Error, {
      action: 'getPayoutsByStylistId',
      stylistId: hashId(stylistId),
    });
    throw error;
  }
}

/**
 * Get stylist details by stylist ID
 */
export async function getStylistById(stylistId: number): Promise<any> {
  try {
    const stylists = await directus.request(
      readItems('stylists', {
        filter: {
          id: { _eq: stylistId }
        },
        limit: 1,
        fields: ['*', 'user.*', 'user_profile.*']
      })
    );

    if (!stylists || stylists.length === 0) {
      throw new Error(`Stylist ${stylistId} not found`);
    }

    return stylists[0];
  } catch (error: any) {
    logError(error as Error, {
      action: 'getStylistById',
      stylistId: hashId(stylistId),
    });
    throw error;
  }
}

export { directus };

