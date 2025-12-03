/**
 * useStripeConnect Hook
 * React hook for managing Stripe Connect account operations
 */

import { useState, useCallback } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface ConnectAccountStatus {
  hasAccount: boolean;
  accountId?: string;
  onboardingStatus: 'pending' | 'in_progress' | 'completed' | 'failed';
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  currentlyDue: string[];
  pastDue: string[];
  isReady: boolean;
}

export interface ConnectAccountDetails {
  id: string;
  type: string;
  email?: string;
  country?: string;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  defaultCurrency?: string;
  created: number;
}

export function useStripeConnect() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Get stylist ID from Directus using clerk_user_id
   */
  const getStylistId = useCallback(async (): Promise<number | null> => {
    if (!user) return null;

    try {
      // Fetch stylist profile from Directus using clerk_user_id
      const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
      const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || 'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW';
      
      const response = await fetch(
        `${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_eq]=${user.id}&fields=id&limit=1`,
        {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.length > 0) {
          return data.data[0].id;
        }
      }
    } catch (err) {
      console.error('Error getting stylist ID:', err);
    }

    return null;
  }, [user]);

  /**
   * Create a Connect account
   */
  const createConnectAccount = useCallback(async (email: string, country: string = 'DE'): Promise<any> => {
    setLoading(true);
    setError(null);

    try {
      const stylistId = await getStylistId();
      if (!stylistId) {
        throw new Error('Stylist ID not found. Please ensure you are logged in as a stylist.');
      }

      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/api/connect/create-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          stylistId,
          email,
          country,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create Connect account');
      }

      const data = await response.json();
      return data;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to create Connect account';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, getToken, getStylistId]);

  /**
   * Get onboarding link
   */
  const getOnboardingLink = useCallback(async (returnUrl?: string, refreshUrl?: string): Promise<string> => {
    setLoading(true);
    setError(null);

    try {
      const stylistId = await getStylistId();
      if (!stylistId) {
        throw new Error('Stylist ID not found');
      }

      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/api/connect/create-onboarding-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          stylistId,
          returnUrl,
          refreshUrl,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create onboarding link');
      }

      const data = await response.json();
      return data.url;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to get onboarding link';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, getToken, getStylistId]);

  /**
   * Check account status
   */
  const checkAccountStatus = useCallback(async (): Promise<ConnectAccountStatus> => {
    setLoading(true);
    setError(null);

    try {
      const stylistId = await getStylistId();
      if (!stylistId) {
        throw new Error('Stylist ID not found');
      }

      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/api/connect/account-status/${stylistId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get account status');
      }

      const data = await response.json();
      return data;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to check account status';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, getToken, getStylistId]);

  /**
   * Get account details
   */
  const getAccountDetails = useCallback(async (): Promise<ConnectAccountDetails> => {
    setLoading(true);
    setError(null);

    try {
      const stylistId = await getStylistId();
      if (!stylistId) {
        throw new Error('Stylist ID not found');
      }

      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/api/connect/account-details/${stylistId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get account details');
      }

      const data = await response.json();
      return data.account;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to get account details';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, getToken, getStylistId]);

  return {
    loading,
    error,
    createConnectAccount,
    getOnboardingLink,
    checkAccountStatus,
    getAccountDetails,
    getStylistId,
  };
}

