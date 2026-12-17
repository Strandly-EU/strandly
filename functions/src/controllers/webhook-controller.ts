import { Request, Response } from 'express';
import Stripe from 'stripe';
import logger from '../utils/logger.js';

// Initialize Stripe with the latest API version
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-10-29.clover',
});

export const handleWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  // Get the raw body that we saved in the middleware
  const rawBody = req.rawBody;

  if (!rawBody) {
    logger.error('No raw body found in request');
    return res.status(400).json({ error: 'No raw body found' });
  }

  if (!webhookSecret) {
    logger.error('STRIPE_WEBHOOK_SECRET is not set');
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  let event: Stripe.Event;

  try {
    // Use the raw body for signature verification
    event = stripe.webhooks.constructEvent(
      rawBody,
      sig,
      webhookSecret
    );
  } catch (err) {
    const error = err as Error;
    logger.error(`Webhook signature verification failed: ${error.message}`);
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  logger.info(`Processing webhook event: ${event.type}`);

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        logger.info(`PaymentIntent for ${paymentIntent.amount} was successful!`);

        if (paymentIntent.metadata.bookingId) {
          try {
            const { updateBookingPaymentSuccess } = await import('../services/directus-payment-service.js');
            await updateBookingPaymentSuccess({
              bookingId: parseInt(paymentIntent.metadata.bookingId),
              paymentIntentId: paymentIntent.id,
              stripeCustomerId: typeof paymentIntent.customer === 'string' ? paymentIntent.customer : undefined,
              paymentMethodId: typeof paymentIntent.payment_method === 'string' ? paymentIntent.payment_method : undefined,
              amountPaid: paymentIntent.amount,
              currency: paymentIntent.currency,
              receiptUrl: (paymentIntent as any).charges?.data?.[0]?.receipt_url || undefined,
            });
            logger.info(`Booking ${paymentIntent.metadata.bookingId} confirmed via webhook`);
          } catch (err) {
            logger.error(`Failed to update booking ${paymentIntent.metadata.bookingId} via webhook: ${err}`);
          }
        }
        break;

      case 'payment_intent.payment_failed':
        const failedPaymentIntent = event.data.object as Stripe.PaymentIntent;
        logger.error(`Payment failed: ${failedPaymentIntent.last_payment_error?.message}`);

        if (failedPaymentIntent.metadata.bookingId) {
          try {
            const { updateBookingPaymentFailed } = await import('../services/directus-payment-service.js');
            await updateBookingPaymentFailed({
              bookingId: parseInt(failedPaymentIntent.metadata.bookingId),
              paymentIntentId: failedPaymentIntent.id,
              errorMessage: failedPaymentIntent.last_payment_error?.message,
            });
            logger.info(`Booking ${failedPaymentIntent.metadata.bookingId} marked as failed via webhook`);
          } catch (err) {
            logger.error(`Failed to update booking ${failedPaymentIntent.metadata.bookingId} via webhook: ${err}`);
          }
        }
        break;

      // Add more event types as needed

      default:
        logger.info(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    logger.error(`Error processing webhook: ${error}`);
    res.status(500).json({ error: 'Internal server error' });
  }
};
