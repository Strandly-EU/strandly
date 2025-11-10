/**
 * Stripe Webhook Handler
 * Processes Stripe webhook events for payment lifecycle management
 */

import { Request, Response } from 'express';
import Stripe from 'stripe';
import * as stripeService from '../stripe/stripe-service.js';
import * as directusPaymentService from '../directus/directus-payment-service.js';

// Store processed event IDs to prevent duplicate processing
const processedEvents = new Set<string>();

// Clean up old event IDs every hour (prevent memory leak)
setInterval(() => {
  if (processedEvents.size > 10000) {
    processedEvents.clear();
    console.log('🧹 Cleared processed events cache');
  }
}, 3600000);

/**
 * Verify webhook signature and construct event
 */
function verifyWebhookSignature(req: Request): Stripe.Event | null {
  const signature = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('❌ STRIPE_WEBHOOK_SECRET is not configured');
    return null;
  }

  if (!signature) {
    console.error('❌ No Stripe signature found in request headers');
    return null;
  }

  try {
    const event = stripeService.constructWebhookEvent(
      req.body,
      signature,
      webhookSecret
    );
    return event;
  } catch (error: any) {
    console.error('❌ Webhook signature verification failed:', error.message);
    return null;
  }
}

/**
 * Check if event has already been processed (idempotency)
 */
function isEventProcessed(eventId: string): boolean {
  return processedEvents.has(eventId);
}

/**
 * Mark event as processed
 */
function markEventAsProcessed(eventId: string): void {
  processedEvents.add(eventId);
}

/**
 * Handle payment_intent.succeeded event
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  console.log(`💰 Payment succeeded: ${paymentIntent.id}`);

  const bookingId = paymentIntent.metadata.bookingId;
  
  if (!bookingId) {
    console.warn('⚠️ No booking ID found in payment intent metadata');
    return;
  }

  try {
    // Update booking in Directus
    await directusPaymentService.updateBookingPaymentSuccess({
      bookingId: parseInt(bookingId),
      paymentIntentId: paymentIntent.id,
      stripeCustomerId: paymentIntent.customer as string,
      paymentMethodId: paymentIntent.payment_method as string,
      amountPaid: paymentIntent.amount,
      currency: paymentIntent.currency,
    });

    console.log(`✅ Booking ${bookingId} marked as paid`);
    
    // Log transaction for audit trail
    await logTransaction({
      paymentIntentId: paymentIntent.id,
      bookingId,
      type: 'payment',
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: 'succeeded',
    });

    // TODO: Send confirmation email
    // TODO: Notify stylist
  } catch (error) {
    console.error(`❌ Failed to update booking ${bookingId}:`, error);
    throw error; // Will trigger webhook retry
  }
}

/**
 * Handle payment_intent.payment_failed event
 */
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  console.log(`❌ Payment failed: ${paymentIntent.id}`);

  const bookingId = paymentIntent.metadata.bookingId;
  const errorMessage = paymentIntent.last_payment_error?.message;

  if (!bookingId) {
    console.warn('⚠️ No booking ID found in payment intent metadata');
    return;
  }

  try {
    // Update booking in Directus
    await directusPaymentService.updateBookingPaymentFailed({
      bookingId: parseInt(bookingId),
      paymentIntentId: paymentIntent.id,
      errorMessage,
    });

    console.log(`⚠️ Booking ${bookingId} payment failed: ${errorMessage}`);
    
    // Log transaction
    await logTransaction({
      paymentIntentId: paymentIntent.id,
      bookingId,
      type: 'payment',
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: 'failed',
      errorMessage,
    });

    // TODO: Send failure notification to customer
  } catch (error) {
    console.error(`❌ Failed to update booking ${bookingId}:`, error);
    throw error;
  }
}

/**
 * Handle payment_intent.canceled event
 */
async function handlePaymentIntentCanceled(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  console.log(`🚫 Payment canceled: ${paymentIntent.id}`);

  const bookingId = paymentIntent.metadata.bookingId;

  if (!bookingId) {
    return;
  }

  try {
    // TODO: Update booking status to 'cancelled'
    console.log(`✅ Booking ${bookingId} payment canceled`);
    
    await logTransaction({
      paymentIntentId: paymentIntent.id,
      bookingId,
      type: 'payment',
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: 'canceled',
    });
  } catch (error) {
    console.error(`❌ Failed to update booking ${bookingId}:`, error);
    throw error;
  }
}

/**
 * Handle charge.refunded event
 */
async function handleChargeRefunded(charge: Stripe.Charge): Promise<void> {
  console.log(`💸 Charge refunded: ${charge.id}`);

  const paymentIntentId = charge.payment_intent as string;
  
  if (!paymentIntentId) {
    console.warn('⚠️ No payment intent ID found in charge');
    return;
  }

  try {
    // Get payment intent to access metadata
    const paymentIntent = await stripeService.getPaymentIntent(paymentIntentId);
    const bookingId = paymentIntent.metadata.bookingId;

    if (!bookingId) {
      console.warn('⚠️ No booking ID found in payment intent metadata');
      return;
    }

    // Update booking in Directus
    await directusPaymentService.updateBookingRefund({
      bookingId: parseInt(bookingId),
      refundAmount: charge.amount_refunded,
      refundReason: charge.refunds?.data[0]?.reason || undefined,
    });

    console.log(`✅ Booking ${bookingId} refunded`);
    
    await logTransaction({
      paymentIntentId,
      bookingId,
      type: 'refund',
      amount: charge.amount_refunded,
      currency: charge.currency,
      status: 'refunded',
    });

    // TODO: Send refund notification
  } catch (error) {
    console.error(`❌ Failed to process refund:`, error);
    throw error;
  }
}

/**
 * Handle customer.subscription.* events (for future use)
 */
async function handleSubscriptionEvent(subscription: Stripe.Subscription, eventType: string): Promise<void> {
  console.log(`📋 Subscription event: ${eventType} - ${subscription.id}`);
  
  // TODO: Implement subscription handling when feature is enabled
  // This is a placeholder for future subscription support
}

/**
 * Log transaction for audit trail
 */
async function logTransaction(data: {
  paymentIntentId: string;
  bookingId: string;
  type: 'payment' | 'refund';
  amount: number;
  currency: string;
  status: string;
  errorMessage?: string;
  stripeEventId?: string;
}): Promise<void> {
  try {
    await directusPaymentService.createTransaction({
      bookingId: parseInt(data.bookingId),
      paymentIntentId: data.paymentIntentId,
      type: data.type,
      status: data.status,
      amount: data.amount,
      currency: data.currency,
      stripeEventId: data.stripeEventId,
      errorMessage: data.errorMessage,
    });

    console.log('📝 Transaction logged:', {
      ...data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error logging transaction:', error);
    // Don't throw - logging failure shouldn't fail the webhook
  }
}

/**
 * Main webhook handler
 * POST /api/webhooks/stripe
 */
export async function handleStripeWebhook(req: Request, res: Response) {
  // Verify webhook signature
  const event = verifyWebhookSignature(req);

  if (!event) {
    return res.status(400).json({
      error: 'Webhook signature verification failed',
      code: 'SIGNATURE_VERIFICATION_FAILED',
    });
  }

  // Check for duplicate event (idempotency)
  if (isEventProcessed(event.id)) {
    console.log(`⏭️ Skipping already processed event: ${event.id}`);
    return res.status(200).json({ received: true, duplicate: true });
  }

  // Mark event as being processed
  markEventAsProcessed(event.id);

  console.log(`📬 Received webhook event: ${event.type} (${event.id})`);

  try {
    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.canceled':
        await handlePaymentIntentCanceled(event.data.object as Stripe.PaymentIntent);
        break;

      case 'charge.refunded':
        await handleChargeRefunded(event.data.object as Stripe.Charge);
        break;

      // Future subscription events
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await handleSubscriptionEvent(event.data.object as Stripe.Subscription, event.type);
        break;

      default:
        console.log(`ℹ️ Unhandled event type: ${event.type}`);
    }

    // Return success response
    res.status(200).json({ received: true, eventId: event.id });
    console.log(`✅ Successfully processed webhook: ${event.type} (${event.id})`);
  } catch (error: any) {
    console.error(`❌ Error processing webhook ${event.id}:`, error);
    
    // Return 500 to trigger Stripe's retry mechanism
    res.status(500).json({
      error: 'Webhook processing failed',
      code: 'WEBHOOK_PROCESSING_FAILED',
      eventId: event.id,
    });
  }
}

/**
 * Test webhook endpoint (for development)
 * POST /api/webhooks/stripe/test
 */
export async function testWebhookEndpoint(_req: Request, res: Response) {
  res.status(200).json({
    success: true,
    message: 'Stripe webhook endpoint is configured correctly',
    timestamp: new Date().toISOString(),
  });
}
