/**
 * Stripe Connect Client
 * Client for communicating with the Stripe Connect server endpoints
 * Handles stylist billing account setup and onboarding
 */

import { logger } from '@/utils/logger';

// Ensure URL doesn't have trailing slash
const getStripeServerUrl = () => {
  const url = import.meta.env.VITE_STRIPE_SERVER_URL || 'https://stripe-server.sliplane.app';
  return url.replace(/\/+$/, ''); // Remove trailing slashes
};

const STRIPE_SERVER_URL = getStripeServerUrl();

export interface CreateConnectAccountParams {
  stylistId: number;
  email: string;
  country?: string;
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
}

/**
 * Create an account session for Connect components
 */
export async function createAccountSession(
  request: CreateAccountSessionRequest,
  authToken: string
): Promise<CreateAccountSessionResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/connect/account-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create account session');
    }

    const data: CreateAccountSessionResponse = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to create account session', error);
    throw error;
  }
}

export interface CreateConnectAccountResponse {
  success: boolean;
  accountId: string;
  account: {
    id: string;
    type: string;
    email: string;
    country: string;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
  };
  directusAccountId: number;
  message?: string;
}

export interface CreateOnboardingLinkRequest {
  stylistId: number;
  returnUrl?: string;
  refreshUrl?: string;
}

export interface CreateOnboardingLinkResponse {
  success: boolean;
  url: string;
  expiresAt: number;
}

export interface AccountStatusResponse {
  hasAccount: boolean;
  accountId?: string;
  onboardingStatus?: 'pending' | 'in_progress' | 'completed';
  chargesEnabled?: boolean;
  payoutsEnabled?: boolean;
  detailsSubmitted?: boolean;
  currentlyDue?: string[];
  pastDue?: string[];
  isReady?: boolean;
  message?: string;
}

export interface CreateAccountSessionRequest {
  stylistId: number;
  components?: Record<string, unknown>;
}

export interface CreateAccountSessionResponse {
  clientSecret: string;
  expiresAt: number;
}

export interface AccountDetailsResponse {
  account: {
    id: string;
    type: string;
    email: string;
    country: string;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
    defaultCurrency: string;
    created: number;
  };
  directusAccount: any;
}

/**
 * Create a Stripe Connect account for a stylist
 */
export async function createConnectAccount(
  params: CreateConnectAccountParams,
  authToken: string
): Promise<CreateConnectAccountResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/connect/create-account`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const error = await response.json();
      const errorMessage = error.error || 'Failed to create Connect account';
      const errorDetails = error.details ? ` Details: ${JSON.stringify(error.details)}` : '';
      throw new Error(`${errorMessage}${errorDetails} (Stylist ID: ${params.stylistId})`);
    }

    const data: CreateConnectAccountResponse = await response.json();
    logger.info('Connect account created', { accountId: data.accountId, stylistId: params.stylistId });
    return data;
  } catch (error) {
    logger.error('Failed to create Connect account', error);
    throw error;
  }
}

/**
 * Create an onboarding link for a Connect account
 */
export async function createOnboardingLink(
  request: CreateOnboardingLinkRequest,
  authToken: string
): Promise<CreateOnboardingLinkResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/connect/create-onboarding-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create onboarding link');
    }

    const data: CreateOnboardingLinkResponse = await response.json();
    logger.info('Onboarding link created', { stylistId: request.stylistId });
    return data;
  } catch (error) {
    logger.error('Failed to create onboarding link', error);
    throw error;
  }
}

/**
 * Get account status for a stylist
 */
export async function getAccountStatus(
  stylistId: number,
  authToken: string
): Promise<AccountStatusResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/connect/account-status/${stylistId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get account status');
    }

    const data: AccountStatusResponse = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to get account status', error);
    throw error;
  }
}

/**
 * Get account details for a stylist
 */
export async function getAccountDetails(
  stylistId: number,
  authToken: string
): Promise<AccountDetailsResponse> {
  try {
    const response = await fetch(`${STRIPE_SERVER_URL}/api/connect/account-details/${stylistId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get account details');
    }

    const data: AccountDetailsResponse = await response.json();
    return data;
  } catch (error) {
    logger.error('Failed to get account details', error);
    throw error;
  }
}

