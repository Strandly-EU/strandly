/**
 * Stripe Webhook Handler
 * Processes Stripe webhook events for payment lifecycle management
 */

import { Request, Response } from 'express';
import Stripe from 'stripe';
import * as stripeService from '../services/stripe-service.js';
import * as stripeConnectService from '../services/stripe-connect-service.js';
import * as directusPaymentService from '../services/directus-payment-service.js';
import * as emailService from '../services/email-service.js';
import * as metricsService from '../services/metrics-service.js';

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
    // Use default tolerance of 300 seconds (5 minutes) for clock skew
    // This matches Stripe's recommended default
    const event = stripeService.constructWebhookEvent(
      req.body,
      signature,
      webhookSecret,
      300 // tolerance in seconds (default: 300)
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
 * Now includes Connect transfer creation for immediate stylist payouts
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  console.log(`💰 Payment succeeded: ${paymentIntent.id}`);

  const bookingId = paymentIntent.metadata.bookingId;
  const stylistId = paymentIntent.metadata.stylistId;
  
  if (!bookingId) {
    console.warn('⚠️ No booking ID found in payment intent metadata');
    return;
  }

  try {
    // Track payment intent success
    metricsService.trackPaymentIntent('succeeded', paymentIntent.amount);
    // Get booking to find stylist ID if not in metadata
    let bookingStylistId = stylistId ? parseInt(stylistId) : null;
    if (!bookingStylistId) {
      const booking = await directusPaymentService.getBooking(parseInt(bookingId));
      bookingStylistId = booking.stylist_id;
    }

    if (!bookingStylistId) {
      console.error(`❌ No stylist ID found for booking ${bookingId}`);
      throw new Error(`No stylist ID found for booking ${bookingId}`);
    }

    // Get Connect account for stylist
    const connectAccount = await directusPaymentService.getConnectAccountByStylistId(bookingStylistId);
    
    if (!connectAccount) {
      console.warn(`⚠️ No Connect account found for stylist ${bookingStylistId}. Payment recorded but no transfer created.`);
      // Still update booking as paid, but without transfer
      await directusPaymentService.updateBookingPaymentSuccess({
        bookingId: parseInt(bookingId),
        paymentIntentId: paymentIntent.id,
        stripeCustomerId: paymentIntent.customer as string,
        paymentMethodId: paymentIntent.payment_method as string,
        amountPaid: paymentIntent.amount,
        currency: paymentIntent.currency,
      });
      return;
    }

    // Check if account is ready for transfers
    if (!connectAccount.payouts_enabled) {
      console.warn(`⚠️ Connect account ${connectAccount.stripe_account_id} not ready for payouts. Payment recorded but transfer pending.`);
      // Still update booking as paid, but mark payout as pending
      await directusPaymentService.updateBookingPaymentSuccess({
        bookingId: parseInt(bookingId),
        paymentIntentId: paymentIntent.id,
        stripeCustomerId: paymentIntent.customer as string,
        paymentMethodId: paymentIntent.payment_method as string,
        amountPaid: paymentIntent.amount,
        currency: paymentIntent.currency,
      });
      return;
    }

    // Calculate commission (10%) and stylist amount (90%)
    const totalAmount = paymentIntent.amount; // In cents
    const commissionAmount = stripeConnectService.calculateCommission(totalAmount);
    const stylistAmount = stripeConnectService.calculateStylistAmount(totalAmount);

    console.log(`💵 Payment split for booking ${bookingId}:`);
    console.log(`   Total: €${totalAmount / 100}`);
    console.log(`   Commission (10%): €${commissionAmount / 100}`);
    console.log(`   Stylist (90%): €${stylistAmount / 100}`);

    // Create immediate transfer to stylist Connect account
    let transferId: string | null = null;
    let transferStatus: 'pending' | 'processing' | 'completed' | 'failed' = 'pending';

    try {
      const transfer = await stripeConnectService.createTransfer({
        accountId: connectAccount.stripe_account_id,
        amount: stylistAmount,
        currency: paymentIntent.currency,
        metadata: {
          bookingId: bookingId.toString(),
          stylistId: bookingStylistId.toString(),
          paymentIntentId: paymentIntent.id,
        },
        description: `Payout for booking #${bookingId}`,
      });

      transferId = transfer.id;
      // Transfer is created successfully - status will be tracked via payout events
      // For now, assume it's processing (transfers complete when payout is paid)
      transferStatus = 'processing';

      console.log(`✅ Transfer created: ${transferId} - Status: ${transferStatus}`);
    } catch (transferError: any) {
      console.error(`❌ Failed to create transfer for booking ${bookingId}:`, transferError);
      transferStatus = 'failed';
      // Continue to update booking even if transfer fails - we can retry later
    }

    // Update booking with payment and payout information
    await directusPaymentService.updateBookingPaymentSuccess({
      bookingId: parseInt(bookingId),
      paymentIntentId: paymentIntent.id,
      stripeCustomerId: paymentIntent.customer as string,
      paymentMethodId: paymentIntent.payment_method as string,
      amountPaid: paymentIntent.amount,
      currency: paymentIntent.currency,
    });

    // Update booking with payout information
    if (transferId) {
      await directusPaymentService.updateBookingPayout({
        bookingId: parseInt(bookingId),
        transferId,
        commissionAmount,
        stylistPayoutAmount: stylistAmount,
        payoutStatus: transferStatus,
      });

      // Create payout record
      // Map transferStatus to payout status: 'processing' or 'failed' -> 'processing' or 'failed'
      // 'paid' status will be updated via payout.paid webhook event
      const payoutStatus = transferStatus === 'failed' ? 'failed' : 'processing';
      await directusPaymentService.createPayoutRecord({
        bookingId: parseInt(bookingId),
        stylistId: bookingStylistId,
        stripeTransferId: transferId,
        amount: stylistAmount,
        commissionAmount,
        totalAmount,
        currency: paymentIntent.currency,
        status: payoutStatus,
        transferType: 'immediate',
        metadata: {
          paymentIntentId: paymentIntent.id,
        },
      });
    }

    console.log(`✅ Booking ${bookingId} marked as paid with payout information`);
    
    // Log transaction for audit trail
    await logTransaction({
      paymentIntentId: paymentIntent.id,
      bookingId,
      type: 'payment',
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: 'succeeded',
    });

    // Send emails (non-blocking)
    try {
      // Get booking details for email
      const booking = await directusPaymentService.getBooking(parseInt(bookingId));
      
      // Get customer email from payment intent or Stripe customer
      let customerEmail = paymentIntent.receipt_email || '';
      let customerName = paymentIntent.metadata.customerName || '';
      
      if (paymentIntent.customer && typeof paymentIntent.customer === 'string') {
        try {
          const customer = await stripeService.getCustomer(paymentIntent.customer);
          // Handle both Customer and DeletedCustomer types
          if (customer && 'email' in customer && !(customer as any).deleted) {
            customerEmail = (customer as any).email || customerEmail;
            customerName = (customer as any).name || customerName || (customerEmail ? customerEmail.split('@')[0] : '');
          }
        } catch (error) {
          console.warn('Failed to get customer details for email:', error);
        }
      }

      // Get booking details
      const bookingDate = booking.booking_date ? new Date(booking.booking_date).toLocaleDateString() : 'TBD';
      const services = booking.services?.map((s: any) => s.name || s.service?.name || 'Service').join(', ') || 'Service';
      
      // Send customer confirmation email
      if (customerEmail && customerName) {
        await emailService.sendPaymentConfirmationEmail({
          customerEmail,
          customerName,
          bookingId: parseInt(bookingId),
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          services: services.split(', '),
          bookingDate,
          stylistName: booking.stylist?.name || booking.stylist_name || undefined,
        });
      }

      // Get stylist details for notification
      if (bookingStylistId) {
        try {
          // Try to get stylist email from booking data first
          let stylistEmail = '';
          let stylistName = '';
          
          // Check booking.stylist relation (may be nested)
          if (booking.stylist) {
            stylistEmail = booking.stylist.email || 
                          booking.stylist.user?.email || 
                          booking.stylist.user_profile?.email || '';
            stylistName = booking.stylist.name || 
                         (booking.stylist.user?.first_name && booking.stylist.user?.last_name ? 
                          `${booking.stylist.user.first_name} ${booking.stylist.user.last_name}` : '') ||
                         (booking.stylist.user_profile?.first_name && booking.stylist.user_profile?.last_name ?
                          `${booking.stylist.user_profile.first_name} ${booking.stylist.user_profile.last_name}` : '');
          }
          
          // If not found in booking, try to get from Directus directly
          if (!stylistEmail && bookingStylistId) {
            const stylist = await directusPaymentService.getStylistById(bookingStylistId);
            if (stylist) {
              stylistEmail = stylist.email || 
                            stylist.user?.email || 
                            stylist.user_profile?.email || '';
              stylistName = stylist.name || 
                           (stylist.user?.first_name && stylist.user?.last_name ? 
                            `${stylist.user.first_name} ${stylist.user.last_name}` : '') ||
                           (stylist.user_profile?.first_name && stylist.user_profile?.last_name ?
                            `${stylist.user_profile.first_name} ${stylist.user_profile.last_name}` : '');
            }
          }
          
          // Send stylist notification if we have email
          if (stylistEmail && stylistName) {
            await emailService.sendStylistNotificationEmail({
              stylistEmail,
              stylistName,
              bookingId: parseInt(bookingId),
              customerName: customerName || 'Customer',
              services: services.split(', '),
              amount: paymentIntent.amount,
              currency: paymentIntent.currency,
              bookingDate,
            });
          } else {
            console.warn(`⚠️ Could not get stylist email for stylist ${bookingStylistId} - notification skipped`);
          }
        } catch (stylistError) {
          // Don't fail webhook if stylist email fails
          console.warn('Failed to send stylist notification email:', stylistError);
        }
      }
    } catch (emailError) {
      // Don't fail webhook if email fails
      console.error('Failed to send emails:', emailError);
    }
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
    // Track payment intent failure
    metricsService.trackPaymentIntent('failed', paymentIntent.amount);
    metricsService.trackError(
      new Error(errorMessage || 'Payment failed'),
      {
        type: 'payment_failed',
        action: 'handlePaymentIntentFailed',
        paymentIntentId: paymentIntent.id,
        bookingId,
      }
    );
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

    // Send failure notification email (non-blocking)
    try {
      // Get booking details
      const booking = await directusPaymentService.getBooking(parseInt(bookingId));
      
      // Get customer email from payment intent or Stripe customer
      let customerEmail = paymentIntent.receipt_email || '';
      let customerName = paymentIntent.metadata.customerName || '';
      
      if (paymentIntent.customer && typeof paymentIntent.customer === 'string') {
        try {
          const customer = await stripeService.getCustomer(paymentIntent.customer);
          if (customer && 'email' in customer && !(customer as any).deleted) {
            customerEmail = customer.email || customerEmail;
            customerName = customer.name || customerName || (customerEmail ? customerEmail.split('@')[0] : '');
          }
        } catch (error) {
          console.warn('Failed to get customer details for email:', error);
        }
      }

      // Send failure notification email
      if (customerEmail && customerName) {
        await emailService.sendPaymentFailureEmail({
          customerEmail,
          customerName,
          bookingId: parseInt(bookingId),
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          errorMessage,
        });
      }
    } catch (emailError) {
      // Don't fail webhook if email fails
      console.error('Failed to send failure email:', emailError);
    }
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
    // Track payment intent canceled
    metricsService.trackPaymentIntent('canceled', paymentIntent.amount);
    // Update booking status to 'cancelled'
    await directusPaymentService.updateBookingPaymentCanceled({
      bookingId: parseInt(bookingId),
      paymentIntentId: paymentIntent.id,
    });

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
 * Now includes proportional refund handling with transfer reversals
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

    // Get booking to find transfer ID and original amounts
    const booking = await directusPaymentService.getBooking(parseInt(bookingId));
    const originalTotalAmount = paymentIntent.amount; // In cents
    const refundAmount = charge.amount_refunded; // In cents

    // Calculate proportional refunds
    const { proportionalCommissionRefund, proportionalTransferReversal } = 
      await directusPaymentService.handleProportionalRefund({
        bookingId: parseInt(bookingId),
        refundAmount,
        originalTotalAmount,
      });

    // Reverse transfer if one exists
    if (booking.stripe_transfer_id && proportionalTransferReversal > 0) {
      try {
        // Get Connect account for stylist
        const connectAccount = await directusPaymentService.getConnectAccountByStylistId(booking.stylist_id);
        
        if (connectAccount) {
          await stripeConnectService.reverseTransfer({
            transferId: booking.stripe_transfer_id,
            amount: proportionalTransferReversal,
            metadata: {
              bookingId: bookingId.toString(),
              refundReason: 'proportional_refund',
              originalRefundAmount: refundAmount.toString(),
            },
          });

          console.log(`✅ Reversed transfer ${booking.stripe_transfer_id}: €${proportionalTransferReversal / 100}`);
        }
      } catch (transferError: any) {
        console.error(`❌ Failed to reverse transfer for booking ${bookingId}:`, transferError);
        // Continue with refund even if transfer reversal fails
      }
    }

    // Update booking in Directus
    await directusPaymentService.updateBookingRefund({
      bookingId: parseInt(bookingId),
      refundAmount,
      refundReason: charge.refunds?.data[0]?.reason || undefined,
    });

    // Track refund
    metricsService.trackRefund(refundAmount);

    console.log(`✅ Booking ${bookingId} refunded proportionally:`);
    console.log(`   Refund amount: €${refundAmount / 100}`);
    console.log(`   Commission refund: €${proportionalCommissionRefund / 100}`);
    console.log(`   Transfer reversal: €${proportionalTransferReversal / 100}`);
    
    await logTransaction({
      paymentIntentId,
      bookingId,
      type: 'refund',
      amount: refundAmount,
      currency: charge.currency,
      status: 'refunded',
    });

    // Send refund confirmation email (non-blocking)
    try {
      // Get customer email from payment intent or Stripe customer
      let customerEmail = paymentIntent.receipt_email || '';
      let customerName = paymentIntent.metadata.customerName || '';

      if (paymentIntent.customer && typeof paymentIntent.customer === 'string') {
        try {
          const customer = await stripeService.getCustomer(paymentIntent.customer);
          if (customer && 'email' in customer && !(customer as any).deleted) {
            customerEmail = (customer as any).email || customerEmail;
            customerName = (customer as any).name || customerName || (customerEmail ? customerEmail.split('@')[0] : '');
          }
        } catch (error) {
          console.warn('Failed to get customer details for email:', error);
        }
      }

      // Send refund confirmation email
      if (customerEmail && customerName) {
        await emailService.sendRefundConfirmationEmail({
          customerEmail,
          customerName,
          bookingId: parseInt(bookingId),
          refundAmount,
          currency: paymentIntent.currency,
          originalAmount: originalTotalAmount,
        });
      }
    } catch (emailError) {
      // Don't fail webhook if email fails
      console.error('Failed to send refund email:', emailError);
    }
  } catch (error) {
    console.error(`❌ Failed to process refund:`, error);
    throw error;
  }
}

/**
 * Handle transfer.created event
 * Note: Transfer objects don't have a status field.
 * Transfer completion is tracked via payout.paid or payout.failed events.
 */
async function handleTransferCreated(transfer: Stripe.Transfer): Promise<void> {
  console.log(`💸 Transfer created: ${transfer.id}`);

  const bookingId = transfer.metadata?.bookingId;
  
  if (!bookingId) {
    console.log(`ℹ️ Transfer ${transfer.id} has no booking ID in metadata`);
    return;
  }

  try {
    // Track transfer created (status will be updated via payout events)
    metricsService.trackTransfer('succeeded', transfer.amount);
    
    // Transfer created successfully
    // Actual completion status will be tracked via payout.paid or payout.failed events
    console.log(`✅ Transfer ${transfer.id} created for booking ${bookingId}`);
  } catch (error) {
    console.error(`❌ Failed to handle transfer ${transfer.id}:`, error);
    // Track transfer failure
    metricsService.trackTransfer('failed', transfer.amount);
    metricsService.trackError(error as Error, {
      type: 'transfer_failed',
      action: 'handleTransferCreated',
      transferId: transfer.id,
      bookingId,
    });
    // Don't throw - transfer events are informational
  }
}

/**
 * Handle payout.failed event (for transfer failures)
 * Note: Stripe doesn't have a transfer.failed event.
 * Transfer failures are typically indicated via payout.failed events.
 * This handler is kept for future payout.failed event handling.
 */
async function handlePayoutFailed(payout: Stripe.Payout): Promise<void> {
  console.log(`❌ Payout failed: ${payout.id}`);

  // Track payout failure
  metricsService.trackPayout('failed', payout.amount);
  metricsService.trackError(
    new Error('Payout failed'),
    {
      type: 'payout_failed',
      action: 'handlePayoutFailed',
      payoutId: payout.id,
    }
  );

  // Note: To track which booking this relates to, we'd need to:
  // 1. Store transfer ID -> booking ID mapping
  // 2. Retrieve transfers for this payout
  // 3. Find bookings by transfer metadata
  
  // For now, this is a placeholder for future implementation
  console.log(`⚠️ Payout ${payout.id} failed - manual review required`);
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
  const startTime = Date.now();
  
  // Verify webhook signature
  const event = verifyWebhookSignature(req);

  if (!event) {
    // Track webhook failure
    const processingTime = Date.now() - startTime;
    metricsService.trackWebhook(false, processingTime);
    metricsService.trackError(
      new Error('Webhook signature verification failed'),
      {
        type: 'webhook_verification_failed',
        action: 'handleStripeWebhook',
      }
    );
    
    return res.status(400).json({
      error: 'Webhook signature verification failed',
      code: 'SIGNATURE_VERIFICATION_FAILED',
    });
  }

  // Check for duplicate event (idempotency)
  if (isEventProcessed(event.id)) {
    console.log(`⏭️ Skipping already processed event: ${event.id}`);
    const processingTime = Date.now() - startTime;
    metricsService.trackWebhook(true, processingTime);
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

      case 'transfer.created':
        await handleTransferCreated(event.data.object as Stripe.Transfer);
        break;

      case 'payout.paid':
        const payoutPaid = event.data.object as Stripe.Payout;
        metricsService.trackPayout('paid', payoutPaid.amount);
        // Note: Payout paid events are informational - transfers are already tracked
        console.log(`✅ Payout paid: ${payoutPaid.id}`);
        break;

      case 'payout.failed':
        await handlePayoutFailed(event.data.object as Stripe.Payout);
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

    // Track webhook success
    const processingTime = Date.now() - startTime;
    metricsService.trackWebhook(true, processingTime);

    // Return success response
    res.status(200).json({ received: true, eventId: event.id });
    console.log(`✅ Successfully processed webhook: ${event.type} (${event.id})`);
  } catch (error: any) {
    console.error(`❌ Error processing webhook ${event.id}:`, error);
    
    // Track webhook failure
    const processingTime = Date.now() - startTime;
    metricsService.trackWebhook(false, processingTime);
    metricsService.trackError(error as Error, {
      type: 'webhook_processing_failed',
      action: 'handleStripeWebhook',
      eventType: event.type,
      eventId: event.id,
    });
    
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
 * POST /api/payments/webhook/test
 */
export async function testWebhookEndpoint(_req: Request, res: Response) {
  res.status(200).json({
    success: true,
    message: 'Stripe webhook endpoint is configured correctly',
    timestamp: new Date().toISOString(),
    endpoint: '/api/payments/webhook',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ? 'Configured' : 'Not configured',
  });
}

/**
 * Webhook health check endpoint
 * GET /api/payments/webhook/health
 */
export async function webhookHealthCheck(req: Request, res: Response) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  
  // Get server URL from request
  const protocol = req.protocol || 'https';
  const host = req.get('host') || 'stripe.strandlyeu.com';
  const webhookUrl = `${protocol}://${host}/api/payments/webhook`;
  
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    webhook: {
      endpoint: '/api/payments/webhook',
      url: webhookUrl,
      secretConfigured: !!webhookSecret,
      secretFormat: webhookSecret ? (webhookSecret.startsWith('whsec_') ? 'valid' : 'invalid') : 'not_set',
    },
    requiredEvents: [
      'payment_intent.succeeded',
      'payment_intent.payment_failed',
      'payment_intent.canceled',
      'charge.refunded',
      'transfer.created',
      'payout.paid',
      'payout.failed',
    ],
    instructions: {
      step1: 'Create webhook endpoint in Stripe Dashboard',
      step2: `Set endpoint URL to: ${webhookUrl}`,
      step3: 'Select required events',
      step4: 'Get webhook signing secret',
      step5: 'Add STRIPE_WEBHOOK_SECRET to environment variables',
      step6: 'Redeploy stripe-server',
    },
  });
}

