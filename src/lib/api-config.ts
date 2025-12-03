/**
 * API Configuration
 * Centralized configuration for API endpoints
 */

// Determine if we're in development or production
const isDevelopment = import.meta.env.MODE === 'development' || import.meta.env.DEV;

/**
 * Get the base URL for booking/payment API
 * In development: use proxy path (/api) which works with Vite proxy
 * In production: use the full Stripe server URL
 */
export const getBookingApiBaseUrl = (): string => {
  if (isDevelopment) {
    // In dev, use proxy to avoid CORS
    return '/api';
  }
  
  // In production, use the full Stripe server URL (which handles bookings)
  return import.meta.env.VITE_STRIPE_SERVER_URL || 'https://stripe.strandlyeu.com';
};

/**
 * Get the base URL for Directus API
 * In development: use proxy path (/directus) which works with Vite proxy
 * In production: use the full Directus URL
 */
export const getDirectusApiBaseUrl = (): string => {
  if (isDevelopment) {
    // In dev, use proxy to avoid CORS
    // In dev, use proxy to avoid CORS, but return absolute URL for Directus SDK
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    return `${origin}/directus`;
  }
  
  // In production, use the full Directus URL
  return import.meta.env.VITE_DIRECTUS_URL || 'https://mcp.strandlyeu.com';
};

/**
 * Build a full API URL for booking endpoints
 */
export const buildBookingApiUrl = (path: string): string => {
  const baseUrl = getBookingApiBaseUrl();
  // Ensure path starts with /
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  
  // In production, the Stripe server has all routes under /api prefix
  // In development, the proxy already includes /api, so we don't add it again
  if (isDevelopment) {
    // Dev: /api/bookings/123 (proxy handles it)
    return `${baseUrl}${cleanPath}`;
  } else {
    // Production: https://stripe.strandlyeu.com/api/bookings/123
    return `${baseUrl}/api${cleanPath}`;
  }
};

/**
 * Build a full API URL for Directus endpoints
 */
export const buildDirectusApiUrl = (path: string): string => {
  const baseUrl = getDirectusApiBaseUrl();
  // Ensure path starts with /
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
};
