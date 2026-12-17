/**
 * Stripe Connect Service
 * Handles all Stripe Connect marketplace operations including account creation,
 * onboarding, transfers, and commission calculations
 */

import Stripe from 'stripe';
import { stripe } from './stripe-service.js';
import * as dotenv from 'dotenv';
import { logger, logError } from '../utils/logger.js';
import crypto from 'crypto';

dotenv.config();

// Hash function for anonymizing IDs in logs
function hashId(id: string | number): string {
  return crypto.createHash('sha256').update(String(id)).digest('hex').substring(0, 16);
}

// Commission percentage (10%)
const COMMISSION_PERCENTAGE = parseFloat(process.env.STRIPE_COMMISSION_PERCENTAGE || '10');

/**
 * Calculate commission amount (10% of total)
 */
export function calculateCommission(totalAmount: number, commissionPercent: number = COMMISSION_PERCENTAGE): number {
  return Math.round(totalAmount * (commissionPercent / 100));
}

/**
 * Calculate stylist payout amount (90% of total)
 */
export function calculateStylistAmount(totalAmount: number, commissionPercent: number = COMMISSION_PERCENTAGE): number {
  const commission = calculateCommission(totalAmount, commissionPercent);
  return totalAmount - commission;
}

/**
 * Create a Stripe Connect Express account for a stylist
 */
export async function createConnectAccount(params: {
  stylistId: number;
  email: string;
  country?: string;
  type?: 'express' | 'standard';
  businessProfile?: {
    name?: string;
    url?: string;
    mcc?: string;
  };
  individual?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  };
}): Promise<Stripe.Account> {
  const { stylistId, email, country = 'DE', type = 'express', businessProfile, individual } = params;

  try {
    const accountParams: Stripe.AccountCreateParams = {
      type: type,
      country: country,
      email: email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata: {
        stylist_id: stylistId.toString(),
        platform: 'strandly',
      },
    };

    // Add prefill data if provided
    if (businessProfile) {
      accountParams.business_profile = {
        name: businessProfile.name,
        url: businessProfile.url,
        mcc: businessProfile.mcc || '7230', // Beauty Shops and Barber Shops
      };
    }

    if (individual) {
      // For Express accounts, individual data is often prefilled via business_profile or during onboarding
      // But we can set some initial values if allowed by the account type
      // Note: Express accounts have limitations on what can be prefilled directly in the create call vs update
    }

    const account = await stripe.accounts.create(accountParams);

    logger.info('Stripe Connect account created', {
      accountId: hashId(account.id),
      stylistId: hashId(stylistId),
      type,
      country,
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
 * Create a Stripe Account Session for embedded Connect components
 */
export async function createAccountSession(params: {
  accountId: string;
  components?: Stripe.AccountSessionCreateParams.Components;
}): Promise<Stripe.AccountSession> {
  const { accountId, components } = params;

  try {
    const sessionResponse = await stripe.accountSessions.create({
      account: accountId,
      components: components || {
        account_onboarding: {
          enabled: true,
        },
      },
    }) as Stripe.Response<Stripe.AccountSession> | Stripe.AccountSession;

    const sessionData = ('data' in sessionResponse ? sessionResponse.data : sessionResponse) as Stripe.AccountSession;

    logger.info('Account session created', {
      accountId: hashId(accountId),
      sessionId: hashId(sessionData.client_secret.substring(0, 10)),
    });

    return sessionData;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createAccountSession',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Retrieve a Connect account
 */
export async function getConnectAccount(accountId: string): Promise<Stripe.Account> {
  try {
    const account = await stripe.accounts.retrieve(accountId);
    return account;
  } catch (error: any) {
    logError(error as Error, {
      action: 'getConnectAccount',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Update a Connect account
 */
export async function updateConnectAccount(
  accountId: string,
  params: Stripe.AccountUpdateParams
): Promise<Stripe.Account> {
  try {
    const account = await stripe.accounts.update(accountId, params);
    logger.info('Connect account updated', {
      accountId: hashId(accountId),
    });
    return account;
  } catch (error: any) {
    logError(error as Error, {
      action: 'updateConnectAccount',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Delete a Connect account
 */
export async function deleteConnectAccount(accountId: string): Promise<Stripe.DeletedAccount> {
  try {
    const deleted = await stripe.accounts.del(accountId);
    logger.info('Connect account deleted', {
      accountId: hashId(accountId),
    });
    return deleted;
  } catch (error: any) {
    logError(error as Error, {
      action: 'deleteConnectAccount',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Create an account link for onboarding
 */
export async function createAccountLink(params: {
  accountId: string;
  returnUrl: string;
  refreshUrl: string;
  type?: 'account_onboarding' | 'account_update';
}): Promise<Stripe.AccountLink> {
  const { accountId, returnUrl, refreshUrl, type = 'account_onboarding' } = params;

  try {
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: type,
    });

    logger.info('Account link created', {
      accountId: hashId(accountId),
      type,
      expiresAt: accountLink.expires_at,
    });
    return accountLink;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createAccountLink',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Get account onboarding status
 */
export async function getAccountOnboardingStatus(accountId: string): Promise<{
  detailsSubmitted: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  currentlyDue: string[];
  pastDue: string[];
}> {
  try {
    const account = await stripe.accounts.retrieve(accountId);

    return {
      detailsSubmitted: account.details_submitted || false,
      chargesEnabled: account.charges_enabled || false,
      payoutsEnabled: account.payouts_enabled || false,
      currentlyDue: account.requirements?.currently_due || [],
      pastDue: account.requirements?.past_due || [],
    };
  } catch (error: any) {
    logError(error as Error, {
      action: 'getAccountOnboardingStatus',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Check account capabilities
 */
export async function checkAccountCapabilities(accountId: string): Promise<{
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
}> {
  try {
    const account = await stripe.accounts.retrieve(accountId);

    return {
      chargesEnabled: account.charges_enabled || false,
      payoutsEnabled: account.payouts_enabled || false,
      detailsSubmitted: account.details_submitted || false,
    };
  } catch (error: any) {
    logError(error as Error, {
      action: 'checkAccountCapabilities',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Create a transfer to a Connect account (immediate payout)
 */
export async function createTransfer(params: {
  accountId: string;
  amount: number; // Amount in cents
  currency?: string;
  metadata?: Record<string, string>;
  description?: string;
}): Promise<Stripe.Transfer> {
  const { accountId, amount, currency = 'eur', metadata = {}, description } = params;

  try {
    const transfer = await stripe.transfers.create({
      amount: Math.round(amount),
      currency: currency.toLowerCase(),
      destination: accountId,
      metadata: {
        ...metadata,
        platform: 'strandly',
      },
      description: description || 'Stylist payout from Strandly',
    });

    logger.info('Transfer created', {
      transferId: hashId(transfer.id),
      accountId: hashId(accountId),
      amount: amount / 100,
      currency,
    });
    return transfer;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createTransfer',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * Retrieve a transfer
 */
export async function getTransfer(transferId: string): Promise<Stripe.Transfer> {
  try {
    const transfer = await stripe.transfers.retrieve(transferId);
    return transfer;
  } catch (error: any) {
    logError(error as Error, {
      action: 'getTransfer',
      transferId: hashId(transferId),
    });
    throw error;
  }
}

/**
 * Reverse a transfer (for refunds)
 */
export async function reverseTransfer(params: {
  transferId: string;
  amount?: number; // Partial reversal amount in cents
  metadata?: Record<string, string>;
}): Promise<Stripe.TransferReversal> {
  const { transferId, amount, metadata = {} } = params;

  try {
    const reversalParams: {
      metadata: Record<string, string>;
      amount?: number;
    } = {
      metadata: {
        ...metadata,
        platform: 'strandly',
        reason: 'refund',
      },
    };

    if (amount) {
      reversalParams.amount = Math.round(amount);
    }

    const reversal = await stripe.transfers.createReversal(transferId, reversalParams);

    logger.info('Transfer reversal created', {
      transferId: hashId(transferId),
      reversalId: hashId(reversal.id),
      amount: amount ? amount / 100 : undefined,
      isFullReversal: !amount,
    });
    return reversal;
  } catch (error: any) {
    logError(error as Error, {
      action: 'reverseTransfer',
      transferId: hashId(transferId),
    });
    throw error;
  }
}

/**
 * Create a payment intent with Connect (using application fee method)
 * Note: This is an alternative approach, but we'll use transfers instead
 */
export async function createPaymentIntentWithConnect(params: {
  amount: number;
  stylistAccountId: string;
  currency?: string;
  metadata?: Record<string, string>;
  description?: string;
}): Promise<Stripe.PaymentIntent> {
  const { amount, stylistAccountId, currency = 'eur', metadata = {}, description } = params;

  const commission = calculateCommission(amount);
  const applicationFee = commission;

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount),
      currency: currency.toLowerCase(),
      application_fee_amount: Math.round(applicationFee),
      on_behalf_of: stylistAccountId,
      transfer_data: {
        destination: stylistAccountId,
      },
      metadata: {
        ...metadata,
        platform: 'strandly',
      },
      description: description || 'Strandly booking payment',
    });

    logger.info('Payment intent with Connect created', {
      paymentIntentId: hashId(paymentIntent.id),
      stylistAccountId: hashId(stylistAccountId),
      amount: paymentIntent.amount,
    });
    return paymentIntent;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createPaymentIntentWithConnect',
    });
    throw error;
  }
}

/**
 * Create a payment intent with transfer (our preferred method)
 * Payment goes to platform, then we transfer to stylist
 */
export async function createPaymentIntentWithTransfer(params: {
  amount: number;
  currency?: string;
  metadata?: Record<string, string>;
  description?: string;
  bookingId?: string;
  stylistId?: string;
}): Promise<Stripe.PaymentIntent> {
  const { amount, currency = 'eur', metadata = {}, description, bookingId, stylistId } = params;

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount),
      currency: currency.toLowerCase(),
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        ...metadata,
        ...(bookingId && { bookingId }),
        ...(stylistId && { stylistId }),
        platform: 'strandly',
      },
      description: description || 'Strandly booking payment',
    });

    logger.info('Payment intent for transfer created', {
      paymentIntentId: hashId(paymentIntent.id),
      amount: paymentIntent.amount,
      bookingId: bookingId ? hashId(bookingId) : undefined,
    });
    return paymentIntent;
  } catch (error: any) {
    logError(error as Error, {
      action: 'createPaymentIntentWithTransfer',
    });
    throw error;
  }
}

/**
 * Get account balance
 */
export async function getAccountBalance(accountId: string): Promise<Stripe.Balance> {
  try {
    const balance = await stripe.balance.retrieve({
      stripeAccount: accountId,
    });
    return balance;
  } catch (error: any) {
    logError(error as Error, {
      action: 'getAccountBalance',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

/**
 * List transfers for an account
 */
export async function listAccountTransfers(params: {
  accountId: string;
  limit?: number;
  startingAfter?: string;
}): Promise<Stripe.Transfer[]> {
  const { accountId, limit = 10, startingAfter } = params;

  try {
    const transfers = await stripe.transfers.list({
      destination: accountId,
      limit,
      ...(startingAfter && { starting_after: startingAfter }),
    });

    return transfers.data;
  } catch (error: any) {
    logError(error as Error, {
      action: 'listAccountTransfers',
      accountId: hashId(accountId),
    });
    throw error;
  }
}

export { COMMISSION_PERCENTAGE };

