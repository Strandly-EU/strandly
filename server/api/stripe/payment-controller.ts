/**
 * Payment Controller
 * Handles HTTP endpoints for payment operations
 */

import { Request, Response } from 'express';
import * as stripeService from './stripe-service.js';
import { formatAmountForStripe, formatAmountForDisplay } from './stripe-service.js';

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

    // Create payment intent
    const paymentIntent = await stripeService.createPaymentIntent({
      amount: amountInCents,
      currency,
      customerId: stripeCustomerId,
      metadata: {
        bookingId: bookingId.toString(),
        ...metadata,
      },
      description: description || `Booking #${bookingId}`,
      bookingId: bookingId.toString(),
      savePaymentMethod,
    });

    // Return response
    res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: formatAmountForDisplay(paymentIntent.amount, currency),
      currency: paymentIntent.currency,
      status: paymentIntent.status,
      customerId: stripeCustomerId,
    });

    console.log(`✅ Payment intent created: ${paymentIntent.id} for booking ${bookingId}`);
  } catch (error: any) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({
      error: error.message || 'Failed to create payment intent',
      code: 'PAYMENT_INTENT_CREATION_FAILED',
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
      // TODO: Update booking status in Directus
      // This will be handled by webhook for reliability
      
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

      console.log(`✅ Payment confirmed: ${paymentIntentId} for booking ${bookingId}`);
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
    console.error('Error confirming payment:', error);
    res.status(500).json({
      error: error.message || 'Failed to confirm payment',
      code: 'PAYMENT_CONFIRMATION_FAILED',
    });
  }
}

/**
 * Get payment status
 * GET /api/payments/:paymentIntentId
 */
export async function getPaymentStatus(req: Request, res: Response) {
  try {
    const { paymentIntentId } = req.params;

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
    console.error('Error retrieving payment status:', error);
    res.status(500).json({
      error: error.message || 'Failed to retrieve payment status',
      code: 'PAYMENT_STATUS_RETRIEVAL_FAILED',
    });
  }
}

/**
 * Create a refund
 * POST /api/payments/refund
 */
export async function createRefund(req: Request, res: Response) {
  try {
    const {
      paymentIntentId,
      amount,
      reason = 'requested_by_customer',
      metadata = {},
    } = req.body;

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

    console.log(`✅ Refund created: ${refund.id} for payment ${paymentIntentId}`);
  } catch (error: any) {
    console.error('Error creating refund:', error);
    res.status(500).json({
      error: error.message || 'Failed to create refund',
      code: 'REFUND_CREATION_FAILED',
    });
  }
}

/**
 * List customer payment methods
 * GET /api/payments/payment-methods/:customerId
 */
export async function listPaymentMethods(req: Request, res: Response) {
  try {
    const { customerId } = req.params;
    const { type = 'card' } = req.query;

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
    console.error('Error listing payment methods:', error);
    res.status(500).json({
      error: error.message || 'Failed to list payment methods',
      code: 'PAYMENT_METHODS_LIST_FAILED',
    });
  }
}

/**
 * Detach payment method
 * DELETE /api/payments/payment-methods/:paymentMethodId
 */
export async function detachPaymentMethod(req: Request, res: Response) {
  try {
    const { paymentMethodId } = req.params;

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

    console.log(`✅ Payment method detached: ${paymentMethodId}`);
  } catch (error: any) {
    console.error('Error detaching payment method:', error);
    res.status(500).json({
      error: error.message || 'Failed to detach payment method',
      code: 'PAYMENT_METHOD_DETACH_FAILED',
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

    console.log(`✅ Default payment method set: ${paymentMethodId} for customer ${customerId}`);
  } catch (error: any) {
    console.error('Error setting default payment method:', error);
    res.status(500).json({
      error: error.message || 'Failed to set default payment method',
      code: 'SET_DEFAULT_PAYMENT_METHOD_FAILED',
    });
  }
}
