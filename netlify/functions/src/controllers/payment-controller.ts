/**
 * Payment Controller
 * Handles HTTP endpoints for payment operations
 */

import { Request, Response } from 'express';
import * as stripeService from '../services/stripe-service.js';
import { formatAmountForStripe, formatAmountForDisplay } from '../services/stripe-service.js';
import * as metricsService from '../services/metrics-service.js';
import { logger, logError, logAccess } from '../utils/logger.js';
import crypto from 'crypto';

// Hash function for anonymizing IDs in logs
function hashId(id: string | number): string {
  return crypto.createHash('sha256').update(String(id)).digest('hex').substring(0, 16);
}

// Generate request ID for tracking
function getRequestId(req: Request): string {
  return (req as any).id || crypto.randomUUID();
}

/**
 * Create a payment intent
 * POST /api/payments/create-intent
 */
export async function createPaymentIntent(req: Request, res: Response) {
  try {
    const {
      bookingId,
      amount,
      currency = 'eur',
      customerId,
      customerEmail,
      customerName,
      metadata = {},
      description,
      savePaymentMethod = false,
      userId,
    } = req.body;

    // Validation
    if (!amount || amount <= 0) {
      return res.status(400).json({
        error: 'Invalid amount',
        code: 'INVALID_AMOUNT',
      });
    }

    if (!bookingId) {
      return res.status(400).json({
        error: 'Booking ID is required',
        code: 'BOOKING_ID_REQUIRED',
      });
    }

    // Convert amount to cents
    const amountInCents = formatAmountForStripe(amount, currency);

    // Create or get customer if email provided
    let stripeCustomerId = customerId;
    if (customerEmail && !customerId) {
      const customer = await stripeService.createOrGetCustomer({
        userId: userId || `booking_${bookingId}`,
        email: customerEmail,
        name: customerName,
        metadata: {
          bookingId: bookingId.toString(),
        },
      });
      stripeCustomerId = customer.id;
    }

    // Get stylist ID from booking if not provided
    let stylistId = metadata.stylistId;
    if (!stylistId && bookingId) {
      try {
        // Try to get booking to find stylist ID
        const { getBooking } = await import('../services/directus-payment-service.js');
        const booking = await getBooking(parseInt(bookingId));
        if (booking?.stylist_id) {
          stylistId = booking.stylist_id.toString();
        }
      } catch (error: any) {
        logger.warn('Could not fetch booking for stylist ID', {
          bookingId: hashId(bookingId),
          requestId: getRequestId(req),
        });
      }
    }

    // Prepare Connect parameters
    let transferData: { destination: string } | undefined;
    let applicationFeeAmount: number | undefined;

    if (stylistId) {
      try {
        const { getConnectAccountByStylistId } = await import('../services/directus-payment-service.js');
        const connectAccount = await getConnectAccountByStylistId(stylistId);

        if (connectAccount && connectAccount.stripe_account_id && connectAccount.charges_enabled) {
          transferData = {
            destination: connectAccount.stripe_account_id,
          };

          // Calculate application fee from environment variable
          // Note: amountInCents is already in cents
          const commissionPercentage = parseFloat(process.env.STRIPE_COMMISSION_PERCENTAGE || '10');
          applicationFeeAmount = Math.round(amountInCents * (commissionPercentage / 100));

          logger.info('Routing payment to Connect account', {
            stylistId: hashId(stylistId),
            stripeAccountId: hashId(connectAccount.stripe_account_id),
            amount: amountInCents,
            fee: applicationFeeAmount,
          });
        } else {
          logger.warn('Stylist has no active Connect account, processing as platform payment', {
            stylistId: hashId(stylistId),
            hasAccount: !!connectAccount,
            chargesEnabled: connectAccount?.charges_enabled
          });
        }
      } catch (error) {
        logger.error('Failed to fetch Connect account for payment routing', { error });
      }
    }

    // Create payment intent
    const paymentIntent = await stripeService.createPaymentIntent({
      amount: amountInCents,
      currency,
      customerId: stripeCustomerId,
      metadata: {
        bookingId: bookingId.toString(),
        ...(stylistId && { stylistId }),
        ...metadata,
      },
      description: description || `Booking #${bookingId}`,
      bookingId: bookingId.toString(),
      savePaymentMethod,
      transferData,
      applicationFeeAmount,
    });

    // Return response
    const requestId = getRequestId(req);
    res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: formatAmountForDisplay(paymentIntent.amount, currency),
      currency: paymentIntent.currency,
      status: paymentIntent.status,
      customerId: stripeCustomerId,
      requestId,
    });

    logger.info('Payment intent created', {
      paymentIntentId: hashId(paymentIntent.id),
      bookingId: hashId(bookingId),
      amount: formatAmountForDisplay(paymentIntent.amount, currency),
      currency,
      requestId,
      userId: req.user?.id ? hashId(req.user.id) : undefined,
    });

    logAccess('createPaymentIntent', req, 'success', { requestId });
  } catch (error: any) {
    const requestId = getRequestId(req);

    // Track error
    metricsService.trackError(error as Error, {
      type: 'payment_intent_creation_failed',
      action: 'createPaymentIntent',
      requestId,
      userId: req.user?.id ? hashId(req.user.id) : undefined,
    });

    logError(error as Error, {
      action: 'createPaymentIntent',
      requestId,
      userId: req.user?.id ? hashId(req.user.id) : undefined,
    });

    logAccess('createPaymentIntent', req, 'failure', { requestId });

    res.status(500).json({
      error: 'Failed to create payment intent. Please try again.',
      code: 'PAYMENT_INTENT_CREATION_FAILED',
      requestId,
    });
  }
}

/**
 * Confirm payment
 * POST /api/payments/confirm
 */
export async function confirmPayment(req: Request, res: Response) {
  try {
    const { paymentIntentId, bookingId } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({
        error: 'Payment intent ID is required',
        code: 'PAYMENT_INTENT_ID_REQUIRED',
      });
    }

    // Retrieve payment intent to verify status
    const paymentIntent = await stripeService.getPaymentIntent(paymentIntentId);

    // Check if payment is successful
    if (paymentIntent.status === 'succeeded') {
      // Note: Booking status update is handled by webhook for reliability
      // This ensures the update happens even if the client disconnects

      res.status(200).json({
        success: true,
        paymentIntent: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          amount: formatAmountForDisplay(paymentIntent.amount, paymentIntent.currency),
          currency: paymentIntent.currency,
        },
        bookingId,
      });

      logger.info('Payment confirmed', {
        paymentIntentId: hashId(paymentIntentId),
        bookingId: bookingId ? hashId(bookingId) : undefined,
        requestId: getRequestId(req),
      });
    } else if (paymentIntent.status === 'requires_action') {
      // 3D Secure or additional authentication required
      res.status(200).json({
        success: false,
        requiresAction: true,
        clientSecret: paymentIntent.client_secret,
        status: paymentIntent.status,
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Payment not completed',
        status: paymentIntent.status,
      });
    }
  } catch (error: any) {
    const requestId = getRequestId(req);

    // Track error
    metricsService.trackError(error as Error, {
      type: 'payment_confirmation_failed',
      action: 'confirmPayment',
      requestId,
    });

    logError(error as Error, {
      action: 'confirmPayment',
      requestId,
    });

    res.status(500).json({
      error: 'Failed to confirm payment. Please try again.',
      code: 'PAYMENT_CONFIRMATION_FAILED',
      requestId,
    });
  }
}

/**
 * Get payment status
 * GET /api/payments/:paymentIntentId
 */
export async function getPaymentStatus(req: Request, res: Response) {
  const { paymentIntentId } = req.params;
  const requestId = getRequestId(req);

  try {
    if (!paymentIntentId) {
      return res.status(400).json({
        error: 'Payment intent ID is required',
        code: 'PAYMENT_INTENT_ID_REQUIRED',
      });
    }

    const paymentIntent = await stripeService.getPaymentIntent(paymentIntentId);

    res.status(200).json({
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: formatAmountForDisplay(paymentIntent.amount, paymentIntent.currency),
      currency: paymentIntent.currency,
      paymentMethod: paymentIntent.payment_method,
      created: paymentIntent.created,
      metadata: paymentIntent.metadata,
    });
  } catch (error: any) {
    // Track error
    metricsService.trackError(error as Error, {
      type: 'payment_status_retrieval_failed',
      action: 'getPaymentStatus',
      paymentIntentId: paymentIntentId ? hashId(paymentIntentId) : undefined,
      requestId,
    });

    logError(error as Error, {
      action: 'getPaymentStatus',
      paymentIntentId: paymentIntentId ? hashId(paymentIntentId) : undefined,
      requestId,
    });

    res.status(500).json({
      error: 'Failed to retrieve payment status. Please try again.',
      code: 'PAYMENT_STATUS_RETRIEVAL_FAILED',
      requestId,
    });
  }
}

/**
 * Create a refund
 * POST /api/payments/refund
 */
export async function createRefund(req: Request, res: Response) {
  const {
    paymentIntentId,
    amount,
    reason = 'requested_by_customer',
    metadata = {},
  } = req.body;
  const requestId = getRequestId(req);

  try {
    if (!paymentIntentId) {
      return res.status(400).json({
        error: 'Payment intent ID is required',
        code: 'PAYMENT_INTENT_ID_REQUIRED',
      });
    }

    // Get payment intent to get currency
    const paymentIntent = await stripeService.getPaymentIntent(paymentIntentId);

    // Convert amount if provided
    const refundAmount = amount
      ? formatAmountForStripe(amount, paymentIntent.currency)
      : undefined;

    const refund = await stripeService.createRefund({
      paymentIntentId,
      amount: refundAmount,
      reason: reason as any,
      metadata,
    });

    res.status(200).json({
      refundId: refund.id,
      status: refund.status,
      amount: formatAmountForDisplay(refund.amount, refund.currency || 'eur'),
      currency: refund.currency,
      reason: refund.reason,
      created: refund.created,
    });

    // Track refund (webhook will also track, but track here for API-level metrics)
    metricsService.trackRefund(refund.amount);

    logger.info('Refund created', {
      refundId: hashId(refund.id),
      paymentIntentId: hashId(paymentIntentId),
      amount: formatAmountForDisplay(refund.amount, refund.currency || 'eur'),
      requestId,
    });
  } catch (error: any) {
    // Track error
    metricsService.trackError(error as Error, {
      type: 'refund_failed',
      action: 'createRefund',
      paymentIntentId: paymentIntentId ? hashId(paymentIntentId) : undefined,
      requestId,
    });

    logError(error as Error, {
      action: 'createRefund',
      paymentIntentId: paymentIntentId ? hashId(paymentIntentId) : undefined,
      requestId,
    });

    res.status(500).json({
      error: 'Failed to create refund. Please try again.',
      code: 'REFUND_CREATION_FAILED',
      requestId,
    });
  }
}

/**
 * List customer payment methods
 * GET /api/payments/payment-methods/:customerId
 */
export async function listPaymentMethods(req: Request, res: Response) {
  const { customerId } = req.params;
  const { type = 'card' } = req.query;
  const requestId = getRequestId(req);

  try {
    if (!customerId) {
      return res.status(400).json({
        error: 'Customer ID is required',
        code: 'CUSTOMER_ID_REQUIRED',
      });
    }

    const paymentMethods = await stripeService.listCustomerPaymentMethods(
      customerId,
      type as any
    );

    const formattedMethods = paymentMethods.map(pm => ({
      id: pm.id,
      type: pm.type,
      card: pm.card ? {
        brand: pm.card.brand,
        last4: pm.card.last4,
        expMonth: pm.card.exp_month,
        expYear: pm.card.exp_year,
      } : undefined,
      sepaDebit: pm.sepa_debit ? {
        last4: pm.sepa_debit.last4,
        bankCode: pm.sepa_debit.bank_code,
        country: pm.sepa_debit.country,
      } : undefined,
      billingDetails: pm.billing_details,
      created: pm.created,
    }));

    res.status(200).json({
      paymentMethods: formattedMethods,
      count: formattedMethods.length,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'listPaymentMethods',
      customerId: customerId ? hashId(customerId) : undefined,
      requestId,
    });

    res.status(500).json({
      error: 'Failed to list payment methods. Please try again.',
      code: 'PAYMENT_METHODS_LIST_FAILED',
      requestId,
    });
  }
}

/**
 * Detach payment method
 * DELETE /api/payments/payment-methods/:paymentMethodId
 */
export async function detachPaymentMethod(req: Request, res: Response) {
  const { paymentMethodId } = req.params;
  const requestId = getRequestId(req);

  try {
    if (!paymentMethodId) {
      return res.status(400).json({
        error: 'Payment method ID is required',
        code: 'PAYMENT_METHOD_ID_REQUIRED',
      });
    }

    await stripeService.detachPaymentMethod(paymentMethodId);

    res.status(200).json({
      success: true,
      message: 'Payment method detached successfully',
    });

    logger.info('Payment method detached', {
      paymentMethodId: hashId(paymentMethodId),
      requestId,
    });
  } catch (error: any) {
    logError(error as Error, {
      action: 'detachPaymentMethod',
      paymentMethodId: paymentMethodId ? hashId(paymentMethodId) : undefined,
      requestId,
    });

    res.status(500).json({
      error: 'Failed to detach payment method. Please try again.',
      code: 'PAYMENT_METHOD_DETACH_FAILED',
      requestId,
    });
  }
}

/**
 * Set default payment method
 * POST /api/payments/payment-methods/set-default
 */
export async function setDefaultPaymentMethod(req: Request, res: Response) {
  try {
    const { customerId, paymentMethodId } = req.body;

    if (!customerId || !paymentMethodId) {
      return res.status(400).json({
        error: 'Customer ID and payment method ID are required',
        code: 'REQUIRED_FIELDS_MISSING',
      });
    }

    await stripeService.setDefaultPaymentMethod(customerId, paymentMethodId);

    res.status(200).json({
      success: true,
      message: 'Default payment method updated successfully',
    });

    logger.info('Default payment method set', {
      paymentMethodId: hashId(paymentMethodId),
      customerId: hashId(customerId),
      requestId: getRequestId(req),
    });
  } catch (error: any) {
    const requestId = getRequestId(req);
    logError(error as Error, {
      action: 'setDefaultPaymentMethod',
      requestId,
    });

    res.status(500).json({
      error: 'Failed to set default payment method. Please try again.',
      code: 'SET_DEFAULT_PAYMENT_METHOD_FAILED',
      requestId,
    });
  }
}

