import { logger } from '@/utils/logger';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export interface GeocodeResult {
  lat: number;
  lng: number;
  formatted_address?: string;
  postal_code?: string;
  city?: string;
  country?: string;
}

export interface PostalCodeBounds {
  northeast: { lat: number; lng: number };
  southwest: { lat: number; lng: number };
}

// Cache for geocoded postal codes to minimize API calls
const geocodeCache = new Map<string, GeocodeResult>();
const CACHE_KEY_PREFIX = 'geocode_cache_';
const CACHE_VERSION = 'v1';

/**
 * Load geocode cache from localStorage
 */
function loadCacheFromStorage(): void {
  if (typeof window === 'undefined') return;
  
  try {
    const stored = localStorage.getItem(`${CACHE_KEY_PREFIX}${CACHE_VERSION}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      Object.entries(parsed).forEach(([key, value]) => {
        geocodeCache.set(key, value as GeocodeResult);
      });
      logger.debug('📦 Loaded geocode cache from localStorage:', geocodeCache.size, 'entries');
    }
  } catch (error) {
    logger.error('❌ Failed to load geocode cache from localStorage:', error);
  }
}

/**
 * Save geocode cache to localStorage
 */
function saveCacheToStorage(): void {
  if (typeof window === 'undefined') return;
  
  try {
    const cacheObject = Object.fromEntries(geocodeCache.entries());
    localStorage.setItem(`${CACHE_KEY_PREFIX}${CACHE_VERSION}`, JSON.stringify(cacheObject));
    logger.debug('💾 Saved geocode cache to localStorage:', geocodeCache.size, 'entries');
  } catch (error) {
    logger.error('❌ Failed to save geocode cache to localStorage:', error);
  }
}

// Initialize cache from storage
loadCacheFromStorage();

/**
 * Normalize postal code format for caching
 * Removes spaces and converts to uppercase
 */
function normalizePostalCode(postalCode: string, country?: string): string {
  const normalized = postalCode.replace(/\s+/g, '').toUpperCase();
  return country ? `${country}_${normalized}` : normalized;
}

/**
 * Geocode a postal code to lat/lng coordinates using Google Geocoding API
 * Results are cached to minimize API calls
 */
export async function geocodePostalCode(
  postalCode: string,
  country?: string
): Promise<GeocodeResult | null> {
  if (!postalCode) {
    logger.warn('⚠️ Empty postal code provided to geocodePostalCode');
    return null;
  }

  if (!GOOGLE_MAPS_API_KEY) {
    logger.error('❌ Google Maps API key not configured');
    return null;
  }

  const cacheKey = normalizePostalCode(postalCode, country);

  // Check cache first
  if (geocodeCache.has(cacheKey)) {
    logger.debug('✅ Geocode cache hit for:', cacheKey);
    return geocodeCache.get(cacheKey)!;
  }

  try {
    // Build address string for geocoding
    const address = country 
      ? `${postalCode}, ${country}`
      : postalCode;

    logger.debug('🔍 Geocoding postal code:', address);

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_MAPS_API_KEY}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Geocoding API returned ${response.status}`);
    }

    const data = await response.json();

    if (data.status !== 'OK' || !data.results || data.results.length === 0) {
      logger.warn('⚠️ No results found for postal code:', postalCode);
      return null;
    }

    const result = data.results[0];
    const location = result.geometry.location;

    // Extract address components
    const addressComponents = result.address_components || [];
    const getComponent = (type: string) => 
      addressComponents.find((c: any) => c.types.includes(type))?.long_name;

    const geocodeResult: GeocodeResult = {
      lat: location.lat,
      lng: location.lng,
      formatted_address: result.formatted_address,
      postal_code: getComponent('postal_code') || postalCode,
      city: getComponent('locality') || getComponent('postal_town'),
      country: getComponent('country')
    };

    // Cache the result
    geocodeCache.set(cacheKey, geocodeResult);
    saveCacheToStorage();

    logger.debug('✅ Geocoded postal code:', postalCode, '→', geocodeResult);
    return geocodeResult;

  } catch (error) {
    logger.error('❌ Failed to geocode postal code:', postalCode, error);
    return null;
  }
}

/**
 * Reverse geocode coordinates to get postal code
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<GeocodeResult | null> {
  if (!GOOGLE_MAPS_API_KEY) {
    logger.error('❌ Google Maps API key not configured');
    return null;
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Reverse geocoding API returned ${response.status}`);
    }

    const data = await response.json();

    if (data.status !== 'OK' || !data.results || data.results.length === 0) {
      logger.warn('⚠️ No results found for coordinates:', lat, lng);
      return null;
    }

    const result = data.results[0];
    const addressComponents = result.address_components || [];
    const getComponent = (type: string) => 
      addressComponents.find((c: any) => c.types.includes(type))?.long_name;

    return {
      lat,
      lng,
      formatted_address: result.formatted_address,
      postal_code: getComponent('postal_code'),
      city: getComponent('locality') || getComponent('postal_town'),
      country: getComponent('country')
    };

  } catch (error) {
    logger.error('❌ Failed to reverse geocode:', lat, lng, error);
    return null;
  }
}

/**
 * Batch geocode multiple postal codes
 * Returns a map of postal code to geocode result
 */
export async function batchGeocodePostalCodes(
  postalCodes: Array<{ code: string; country?: string }>
): Promise<Map<string, GeocodeResult>> {
  const results = new Map<string, GeocodeResult>();
  
  // Process in batches to avoid rate limiting
  const BATCH_SIZE = 5;
  const DELAY_MS = 200; // Delay between batches

  for (let i = 0; i < postalCodes.length; i += BATCH_SIZE) {
    const batch = postalCodes.slice(i, i + BATCH_SIZE);
    
    const batchPromises = batch.map(async ({ code, country }) => {
      const result = await geocodePostalCode(code, country);
      if (result) {
        results.set(normalizePostalCode(code, country), result);
      }
    });

    await Promise.all(batchPromises);

    // Delay between batches
    if (i + BATCH_SIZE < postalCodes.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_MS));
    }
  }

  logger.debug('✅ Batch geocoded', results.size, 'postal codes');
  return results;
}

/**
 * Clear the geocode cache
 */
export function clearGeocodeCache(): void {
  geocodeCache.clear();
  if (typeof window !== 'undefined') {
    localStorage.removeItem(`${CACHE_KEY_PREFIX}${CACHE_VERSION}`);
  }
  logger.debug('🗑️ Cleared geocode cache');
}

/**
 * Validate postal code format for EU countries
 */
export function validatePostalCode(postalCode: string, country?: string): boolean {
  if (!postalCode) return false;
  
  const normalized = postalCode.replace(/\s+/g, '');
  
  // EU postal code patterns
  const patterns: Record<string, RegExp> = {
    'DE': /^\d{5}$/, // Germany: 5 digits
    'Germany': /^\d{5}$/,
    'FR': /^\d{5}$/, // France: 5 digits
    'France': /^\d{5}$/,
    'NL': /^\d{4}[A-Z]{2}$/, // Netherlands: 4 digits + 2 letters
    'Netherlands': /^\d{4}[A-Z]{2}$/,
    'BE': /^\d{4}$/, // Belgium: 4 digits
    'Belgium': /^\d{4}$/,
    'AT': /^\d{4}$/, // Austria: 4 digits
    'Austria': /^\d{4}$/,
    'IT': /^\d{5}$/, // Italy: 5 digits
    'Italy': /^\d{5}$/,
    'ES': /^\d{5}$/, // Spain: 5 digits
    'Spain': /^\d{5}$/,
    'PT': /^\d{4}-?\d{3}$/, // Portugal: 4 digits, dash, 3 digits
    'Portugal': /^\d{4}-?\d{3}$/,
  };

  if (country && patterns[country]) {
    return patterns[country].test(normalized);
  }

  // General validation: 4-7 alphanumeric characters
  return /^[A-Z0-9]{4,7}$/.test(normalized);
}

/**
 * Format postal code for display
 */
export function formatPostalCode(postalCode: string, country?: string): string {
  const normalized = postalCode.replace(/\s+/g, '').toUpperCase();
  
  // Country-specific formatting
  if (country === 'NL' || country === 'Netherlands') {
    // Netherlands: 1234 AB
    return normalized.replace(/^(\d{4})([A-Z]{2})$/, '$1 $2');
  }
  
  if (country === 'PT' || country === 'Portugal') {
    // Portugal: 1234-567
    return normalized.replace(/^(\d{4})(\d{3})$/, '$1-$2');
  }
  
  return normalized;
}
