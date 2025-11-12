/**
 * Payment Methods Hook
 * Manage saved payment methods for customers
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/clerk-react';
import { useToast } from '@/hooks/use-toast';
import type { PaymentMethodData } from '@/types/payment';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * List customer payment methods
 */
export function usePaymentMethods(customerId?: string) {
  const { getToken } = useAuth();

  return useQuery({
    queryKey: ['payment-methods', customerId],
    queryFn: async (): Promise<PaymentMethodData[]> => {
      if (!customerId) {
        return [];
      }

      const token = await getToken();

      const response = await fetch(
        `${API_BASE_URL}/api/payments/payment-methods/${customerId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch payment methods');
      }

      const data = await response.json();
      return data.paymentMethods || [];
    },
    enabled: !!customerId,
  });
}

/**
 * Delete payment method
 */
export function useDeletePaymentMethod() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (paymentMethodId: string) => {
      const token = await getToken();

      const response = await fetch(
        `${API_BASE_URL}/api/payments/payment-methods/${paymentMethodId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete payment method');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate payment methods cache
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      
      toast({
        title: 'Payment Method Removed',
        description: 'The payment method has been successfully removed.',
      });
    },
    onError: (error: Error) => {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to remove payment method',
      });
    },
  });
}

/**
 * Set default payment method
 */
export function useSetDefaultPaymentMethod() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: { customerId: string; paymentMethodId: string }) => {
      const token = await getToken();

      const response = await fetch(
        `${API_BASE_URL}/api/payments/payment-methods/set-default`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(params),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to set default payment method');
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate payment methods cache
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      
      toast({
        title: 'Default Payment Method Updated',
        description: 'Your default payment method has been updated.',
      });
    },
    onError: (error: Error) => {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to update default payment method',
      });
    },
  });
}

/**
 * Get display name for payment method
 */
export function getPaymentMethodDisplay(pm: PaymentMethodData): string {
  if (pm.type === 'card' && pm.card) {
    const brand = pm.card.brand.charAt(0).toUpperCase() + pm.card.brand.slice(1);
    return `${brand} •••• ${pm.card.last4}`;
  }
  
  if (pm.type === 'sepa_debit' && pm.sepaDebit) {
    return `SEPA Debit •••• ${pm.sepaDebit.last4}`;
  }
  
  return pm.type.toUpperCase();
}

/**
 * Get card brand icon name
 */
export function getCardBrandIcon(brand?: string): string {
  if (!brand) return 'credit-card';
  
  const iconMap: Record<string, string> = {
    visa: 'credit-card',
    mastercard: 'credit-card',
    amex: 'credit-card',
    discover: 'credit-card',
    diners: 'credit-card',
    jcb: 'credit-card',
    unionpay: 'credit-card',
  };
  
  return iconMap[brand.toLowerCase()] || 'credit-card';
}
