/**
 * Stripe Connect Controller
 * Handles HTTP endpoints for Stripe Connect account management and onboarding
 */

import { Request, Response } from 'express';
import * as stripeConnectService from '../services/stripe-connect-service.js';
import * as directusPaymentService from '../services/directus-payment-service.js';

/**
 * Create a Connect account for a stylist
 * POST /api/connect/create-account
 */
export async function createConnectAccount(req: Request, res: Response) {
  try {
    const { stylistId, email, country = 'DE' } = req.body;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }
    if (!email) {
      return res.status(400).json({
        error: 'Email is required',
        code: 'EMAIL_REQUIRED',
      });
    }

    // Check if account already exists
    const existingAccount = await directusPaymentService.getConnectAccountByStylistId(stylistId);
    if (existingAccount) {
      console.log(`ℹ️ Account already exists for stylist ${stylistId}, checking for updates...`);

      // If we have new prefill data, update the account
      if (req.body.businessProfile || req.body.individual) {
        try {
          console.log(`🔄 Updating existing account ${existingAccount.stripe_account_id} with new prefill data...`);
          await stripeConnectService.updateConnectAccount(
            existingAccount.stripe_account_id,
            {
              business_profile: req.body.businessProfile,
              individual: req.body.individual,
            }
          );
          console.log(`✅ Updated existing account ${existingAccount.stripe_account_id} with prefill data`);
        } catch (updateError) {
          console.warn(`⚠️ Failed to update existing account with prefill data:`, updateError);
          // Continue anyway, as the user can fill this in manually
        }
      }

      return res.status(200).json({
        success: true,
        accountId: existingAccount.stripe_account_id,
        message: 'Connect account already exists',
        account: existingAccount,
      });
    }

    // Create Connect Express account
    const account = await stripeConnectService.createConnectAccount({
      stylistId,
      email,
      country,
      type: 'express',
      businessProfile: req.body.businessProfile,
      individual: req.body.individual,
    });

    // Save to Directus
    const directusAccount = await directusPaymentService.createConnectAccount({
      stylistId,
      stripeAccountId: account.id,
      accountType: 'express',
      email: account.email || email,
      country: account.country || country,
      onboardingStatus: 'pending',
      chargesEnabled: account.charges_enabled || false,
      payoutsEnabled: account.payouts_enabled || false,
      detailsSubmitted: account.details_submitted || false,
    });

    res.status(200).json({
      success: true,
      accountId: account.id,
      account: {
        id: account.id,
        type: account.type,
        email: account.email,
        country: account.country,
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted,
      },
      directusAccountId: directusAccount.id,
    });

    console.log(`✅ Created Connect account ${account.id} for stylist ${stylistId}`);
  } catch (error: any) {
    console.error('Error creating Connect account:', error);
    console.error('Error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    res.status(500).json({
      error: error.message || 'Failed to create Connect account',
      details: error.raw || error.message, // Expose more details for debugging
      code: 'CONNECT_ACCOUNT_CREATION_FAILED',
    });
  }
}

/**
 * Create onboarding link for Connect account
 * POST /api/connect/create-onboarding-link
 */
export async function createOnboardingLink(req: Request, res: Response) {
  try {
    const { stylistId, returnUrl, refreshUrl } = req.body;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }

    // Get Connect account
    const connectAccount = await directusPaymentService.getConnectAccountByStylistId(stylistId);
    if (!connectAccount) {
      return res.status(404).json({
        error: 'Connect account not found. Please create an account first.',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    // Generate return and refresh URLs if not provided
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const finalReturnUrl = returnUrl || `${baseUrl}/dashboard/connect-onboarding?return=true`;
    const finalRefreshUrl = refreshUrl || `${baseUrl}/dashboard/connect-onboarding?refresh=true`;

    // Update status to in_progress
    await directusPaymentService.updateConnectAccountStatus({
      stylistId,
      onboardingStatus: 'in_progress',
    });

    // Determine the correct type of link
    // If the account is already created and we just need to update/verify info, 'account_update' is often safer
    // But 'account_onboarding' is generally the correct entry point for Express accounts
    const type = 'account_onboarding';

    // Create account link
    const accountLink = await stripeConnectService.createAccountLink({
      accountId: connectAccount.stripe_account_id,
      returnUrl: finalReturnUrl,
      refreshUrl: finalRefreshUrl,
      type: type,
    });

    res.status(200).json({
      success: true,
      url: accountLink.url,
      expiresAt: accountLink.expires_at,
    });

    console.log(`✅ Created onboarding link for stylist ${stylistId}`);
  } catch (error: any) {
    console.error('Error creating onboarding link:', error);
    res.status(500).json({
      error: error.message || 'Failed to create onboarding link',
      code: 'ONBOARDING_LINK_CREATION_FAILED',
    });
  }
}

/**
 * Get account status
 * GET /api/connect/account-status/:stylistId
 */
export async function getAccountStatus(req: Request, res: Response) {
  try {
    const { stylistId } = req.params;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }

    // Get Connect account from Directus
    const connectAccount = await directusPaymentService.getConnectAccountByStylistId(parseInt(stylistId));

    if (!connectAccount) {
      return res.status(200).json({
        hasAccount: false,
        message: 'No Connect account found',
      });
    }

    // Get latest status from Stripe
    const accountStatus = await stripeConnectService.getAccountOnboardingStatus(
      connectAccount.stripe_account_id
    );

    // Update Directus with latest status
    await directusPaymentService.updateConnectAccountStatus({
      stylistId: parseInt(stylistId),
      onboardingStatus: accountStatus.detailsSubmitted ? 'completed' : 'in_progress',
      chargesEnabled: accountStatus.chargesEnabled,
      payoutsEnabled: accountStatus.payoutsEnabled,
      detailsSubmitted: accountStatus.detailsSubmitted,
    });

    res.status(200).json({
      hasAccount: true,
      accountId: connectAccount.stripe_account_id,
      onboardingStatus: accountStatus.detailsSubmitted ? 'completed' : 'in_progress',
      chargesEnabled: accountStatus.chargesEnabled,
      payoutsEnabled: accountStatus.payoutsEnabled,
      detailsSubmitted: accountStatus.detailsSubmitted,
      currentlyDue: accountStatus.currentlyDue,
      pastDue: accountStatus.pastDue,
      isReady: accountStatus.chargesEnabled && accountStatus.payoutsEnabled,
    });
  } catch (error: any) {
    console.error('Error getting account status:', error);
    res.status(500).json({
      error: error.message || 'Failed to get account status',
      code: 'ACCOUNT_STATUS_RETRIEVAL_FAILED',
    });
  }
}

/**
 * Get account details
 * GET /api/connect/account-details/:stylistId
 */
export async function getAccountDetails(req: Request, res: Response) {
  try {
    const { stylistId } = req.params;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }

    // Get Connect account from Directus
    const connectAccount = await directusPaymentService.getConnectAccountByStylistId(parseInt(stylistId));

    if (!connectAccount) {
      return res.status(404).json({
        error: 'Connect account not found',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    // Get account details from Stripe
    const account = await stripeConnectService.getConnectAccount(connectAccount.stripe_account_id);

    res.status(200).json({
      account: {
        id: account.id,
        type: account.type,
        email: account.email,
        country: account.country,
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted,
        defaultCurrency: account.default_currency,
        created: account.created,
      },
      directusAccount: connectAccount,
    });
  } catch (error: any) {
    console.error('Error getting account details:', error);
    res.status(500).json({
      error: error.message || 'Failed to get account details',
      code: 'ACCOUNT_DETAILS_RETRIEVAL_FAILED',
    });
  }
}

/**
 * Update account (for future use)
 * PUT /api/connect/account/:stylistId
 */
export async function updateAccount(req: Request, res: Response) {
  try {
    const { stylistId } = req.params;
    const updateParams = req.body;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }

    // Get Connect account
    const connectAccount = await directusPaymentService.getConnectAccountByStylistId(parseInt(stylistId));
    if (!connectAccount) {
      return res.status(404).json({
        error: 'Connect account not found',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    // Update account in Stripe
    const account = await stripeConnectService.updateConnectAccount(
      connectAccount.stripe_account_id,
      updateParams
    );

    res.status(200).json({
      success: true,
      account: {
        id: account.id,
        email: account.email,
        country: account.country,
      },
    });
  } catch (error: any) {
    console.error('Error updating account:', error);
    res.status(500).json({
      error: error.message || 'Failed to update account',
      code: 'ACCOUNT_UPDATE_FAILED',
    });
  }
}

/**
 * Create an Account Session for Connect embedded components
 * POST /api/connect/account-session
 */
export async function createAccountSession(req: Request, res: Response) {
  try {
    const { stylistId, components } = req.body;

    if (!stylistId) {
      return res.status(400).json({
        error: 'Stylist ID is required',
        code: 'STYLIST_ID_REQUIRED',
      });
    }

    const connectAccount = await directusPaymentService.getConnectAccountByStylistId(parseInt(stylistId));
    if (!connectAccount) {
      return res.status(404).json({
        error: 'Connect account not found',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    const session = await stripeConnectService.createAccountSession({
      accountId: connectAccount.stripe_account_id,
      components,
    });

    res.status(200).json({
      clientSecret: session.client_secret,
      expiresAt: session.expires_at,
    });
  } catch (error: any) {
    console.error('Error creating account session:', error);
    res.status(500).json({
      error: error.message || 'Failed to create account session',
      code: 'ACCOUNT_SESSION_CREATION_FAILED',
    });
  }
}

