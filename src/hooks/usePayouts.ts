/**
 * usePayouts Hook
 * React hook for fetching and managing stylist payouts
 */

import { useState, useCallback } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Payout {
  id: string;
  booking_id: number;
  stylist_id: number;
  stripe_transfer_id: string;
  stripe_payout_id?: string;
  amount: number;
  commission_amount: number;
  total_amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'paid' | 'failed' | 'canceled';
  transfer_type: 'immediate' | 'scheduled';
  transferred_at?: string;
  date_created: string;
  date_updated: string;
  metadata?: Record<string, any>;
}

export interface PayoutFilters {
  status?: string;
  limit?: number;
  offset?: number;
}

export function usePayouts() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);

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
   * Fetch payouts for the stylist
   */
  const getPayouts = useCallback(async (filters: PayoutFilters = {}): Promise<Payout[]> => {
    setLoading(true);
    setError(null);

    try {
      const stylistId = await getStylistId();
      if (!stylistId) {
        throw new Error('Stylist ID not found');
      }

      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.limit) queryParams.append('limit', filters.limit.toString());
      if (filters.offset) queryParams.append('offset', filters.offset.toString());

      const token = await getToken();
      const response = await fetch(
        `${API_BASE_URL}/api/payouts/${stylistId}?${queryParams.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch payouts');
      }

      const data = await response.json();
      setPayouts(data.payouts || data || []);
      return data.payouts || data || [];
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to fetch payouts';
      setError(errorMessage);
      setPayouts([]);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, getToken, getStylistId]);

  /**
   * Get single payout details
   */
  const getPayoutDetails = useCallback(async (payoutId: string): Promise<Payout> => {
    setLoading(true);
    setError(null);

    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/api/payouts/details/${payoutId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch payout details');
      }

      const data = await response.json();
      return data.payout || data;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to fetch payout details';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, getToken]);

  return {
    loading,
    error,
    payouts,
    getPayouts,
    getPayoutDetails,
    getStylistId,
  };
}

