/**
 * Stripe Configuration
 * Centralized configuration for Stripe integration across the application
 */

// Ensure URL doesn't have trailing slash
const getStripeServerUrl = () => {
  const url = import.meta.env.VITE_STRIPE_SERVER_URL || 'https://stripe-server.sliplane.app';
  return url.replace(/\/+$/, ''); // Remove trailing slashes
};

export const stripeConfig = {
  // Publishable key (safe to expose to client)
  publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '',
  
  // Stripe Server URL (backend API)
  stripeServerUrl: getStripeServerUrl(),
  
  // Currency configuration (EUR for European market)
  currency: 'eur',
  locale: 'auto', // Auto-detect user's locale
  
  // Payment configuration
  payment: {
    // URLs for payment flow redirects
    successUrl: `${window.location.origin}/booking/success`,
    cancelUrl: `${window.location.origin}/booking/cancel`,
    
    // Payment method types enabled
    paymentMethodTypes: ['card', 'sepa_debit', 'ideal'] as const,
    
    // Automatic payment methods (let Stripe decide based on currency/location)
    automaticPaymentMethods: {
      enabled: true
    }
  },
  
  // Elements appearance configuration matching Strandly design system
  appearance: {
    theme: 'flat' as const,
    variables: {
      colorPrimary: '#6B3F1D', // Strandly brown
      colorBackground: '#e7cfb1', // Warm beige
      colorText: '#1a0f0a', // Cocoa brown
      colorDanger: '#dc2626', // Error red
      fontFamily: 'Open Sans, system-ui, sans-serif',
      spacingUnit: '4px',
      borderRadius: '12px',
      fontSizeBase: '16px',
      fontWeightNormal: '400',
      fontWeightMedium: '500',
      fontWeightBold: '600',
    },
    rules: {
      '.Input': {
        backgroundColor: '#e7cfb1',
        border: '1px solid rgba(107, 63, 29, 0.3)',
        boxShadow: 'none',
        padding: '12px 16px',
      },
      '.Input:focus': {
        border: '2px solid #6B3F1D',
        boxShadow: '0 0 0 3px rgba(107, 63, 29, 0.1)',
      },
      '.Input--invalid': {
        border: '1px solid #dc2626',
      },
      '.Label': {
        color: '#1a0f0a',
        fontSize: '14px',
        fontWeight: '500',
        marginBottom: '8px',
      },
      '.Error': {
        color: '#dc2626',
        fontSize: '14px',
        marginTop: '4px',
      },
      '.Tab': {
        border: '1px solid rgba(107, 63, 29, 0.3)',
        backgroundColor: '#e7cfb1',
      },
      '.Tab--selected': {
        border: '2px solid #6B3F1D',
        backgroundColor: '#e7cfb1',
      },
      '.TabLabel': {
        color: '#1a0f0a',
        fontWeight: '500',
      },
      '.TabIcon': {
        fill: '#6B3F1D',
      },
    },
  },
  
  // Feature flags for future expansion
  features: {
    savePaymentMethod: true,
    subscriptions: false, // Will be enabled in future
    applePay: true,
    googlePay: true,
    sepaDebit: true, // For European customers
    ideal: true, // Dutch payment method
  },
  
  // Business information
  business: {
    name: 'Strandly',
    statementDescriptor: 'STRANDLY', // Max 22 chars, appears on customer's statement
    supportEmail: 'support@strandly.com',
  },
  
  // Webhook configuration (for backend)
  webhook: {
    tolerance: 300, // 5 minutes tolerance for timestamp verification
  }
} as const;

/**
 * Validate Stripe configuration
 */
export function validateStripeConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!stripeConfig.publishableKey) {
    errors.push('VITE_STRIPE_PUBLISHABLE_KEY is not configured');
  }
  
  if (!stripeConfig.publishableKey.startsWith('pk_')) {
    errors.push('Invalid Stripe publishable key format');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Format amount for Stripe (convert to smallest currency unit)
 * EUR uses cents, so multiply by 100
 */
export function formatAmountForStripe(amount: number, currency = 'eur'): number {
  // Zero decimal currencies (JPY, KRW) don't need multiplication
  const zeroDecimalCurrencies = ['jpy', 'krw', 'clp', 'vnd'];
  
  if (zeroDecimalCurrencies.includes(currency.toLowerCase())) {
    return Math.round(amount);
  }
  
  return Math.round(amount * 100);
}

/**
 * Format amount for display (convert from smallest currency unit)
 */
export function formatAmountFromStripe(amount: number, currency = 'eur'): number {
  const zeroDecimalCurrencies = ['jpy', 'krw', 'clp', 'vnd'];
  
  if (zeroDecimalCurrencies.includes(currency.toLowerCase())) {
    return amount;
  }
  
  return amount / 100;
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number, currency = 'eur', locale = 'en-EU'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount);
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(currency = 'eur'): string {
  const symbols: Record<string, string> = {
    eur: '€',
    usd: '$',
    gbp: '£',
    jpy: '¥',
  };
  
  return symbols[currency.toLowerCase()] || currency.toUpperCase();
}
