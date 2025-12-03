import { logger } from '@/utils/logger';

// Create proper URL for Directus SDK
const getDirectusUrl = () => {
  const baseUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
  
  logger.debug('🔍 directus-blog getDirectusUrl - baseUrl:', baseUrl);
  logger.debug('🔍 directus-blog getDirectusUrl - baseUrl type:', typeof baseUrl);
  logger.debug('🔍 directus-blog getDirectusUrl - baseUrl length:', baseUrl?.length);
  
  // Early detection: if we're on a Strandly domain and baseUrl is /api, use direct API
  if (typeof window !== 'undefined' && window.location && 
      window.location.hostname.includes('strandlyeu.com') && 
      baseUrl === '/api') {
    logger.debug('🔍 directus-blog getDirectusUrl - Early detection: Strandly domain with /api, using direct API');
    return 'https://api.strandlyeu.com';
  }
  
  // Check if baseUrl is valid and not empty
  if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    logger.error('❌ Invalid or empty DIRECTUS_URL in directus-blog:', baseUrl);
    logger.debug('🔍 directus-blog getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }
  
  // Handle relative URLs in development (proxy setup)
  if (baseUrl.startsWith('/')) {
    // Check if we're in production and the relative URL would create an invalid endpoint
    if (typeof window !== 'undefined' && window.location) {
      const fullUrl = `${window.location.origin}${baseUrl}`;
      logger.debug('🔍 directus-blog getDirectusUrl - constructed URL:', fullUrl);
      
      // If we're in production and the constructed URL would be invalid (like app.strandlyeu.com/api),
      // use the direct API URL instead
      if (window.location.hostname === 'app.strandlyeu.com' && baseUrl === '/api') {
        logger.debug('🔍 directus-blog getDirectusUrl - Production detected, using direct API URL instead of proxy');
        return 'https://api.strandlyeu.com';
      }
      
      return fullUrl;
    }
    // Fallback for server-side rendering
    const fallbackUrl = `http://localhost:8083${baseUrl}`;
    logger.debug('🔍 directus-blog getDirectusUrl - fallback URL:', fallbackUrl);
    return fallbackUrl;
  }
  
  // Validate the URL for absolute URLs
  try {
    const url = new URL(baseUrl);
    logger.debug('🔍 directus-blog getDirectusUrl - valid absolute URL:', baseUrl);
    logger.debug('🔍 directus-blog getDirectusUrl - URL protocol:', url.protocol);
    logger.debug('🔍 directus-blog getDirectusUrl - URL hostname:', url.hostname);
    return baseUrl;
  } catch (error) {
    logger.error('❌ Invalid DIRECTUS_URL in directus-blog:', baseUrl, error);
    logger.error('❌ Error details:', error instanceof Error ? error.message : String(error));
    // Fallback to default production URL
    logger.debug('🔍 directus-blog getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = (
  import.meta.env.VITE_DIRECTUS_TOKEN ||
  (import.meta.env as any).VITE_DIRECTUS_STATIC_TOKEN ||
  'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW' ||
  (typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('access_token') ||
       window.localStorage?.getItem('VITE_DIRECTUS_TOKEN') || '')
    : '')
);

logger.debug('🔍 directus-blog Final DIRECTUS_URL:', DIRECTUS_URL);
logger.debug('🔍 directus-blog Final DIRECTUS_TOKEN:', DIRECTUS_TOKEN ? 'Present' : 'Missing');

class DirectusFetchError extends Error {
  status?: number;
  endpoint: string;
  url: string;
  details?: unknown;
  constructor(message: string, info: { status?: number; endpoint: string; url: string; details?: unknown }) {
    super(message);
    this.name = 'DirectusFetchError';
    this.status = info.status;
    this.endpoint = info.endpoint;
    this.url = info.url;
    this.details = info.details;
  }
}

export const directusFetch = async (endpoint: string, options?: RequestInit) => {
  // Prefer proxy only in local dev; use direct API in production
  const isLocal = typeof window !== 'undefined' && (/localhost|127.0.0.1/.test(window.location.hostname));
  const useProxy = !!import.meta.env.DEV && isLocal;
  const urlToFetch = useProxy ? `/api${endpoint}` : `${DIRECTUS_URL}${endpoint}`;

  if (import.meta.env.DEV) {
    logger.debug('[Directus] request →', urlToFetch, { useProxy, DIRECTUS_URL });
  }

  try {
    const response = await fetch(urlToFetch, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(DIRECTUS_TOKEN ? { Authorization: `Bearer ${DIRECTUS_TOKEN}` } : {}),
      },
      ...options,
    });

    if (!response.ok) {
      let message = 'Failed to fetch data from Directus';
      let details: unknown = undefined;
      try {
        details = await response.json();
        // @ts-expect-error best-effort message extraction
        message = details?.errors?.[0]?.message || message;
      } catch (_e) {
        // ignore JSON parse error
      }
      throw new DirectusFetchError(message, { status: response.status, endpoint, url: urlToFetch, details });
    }

    return response.json();
  } catch (error) {
    logger.error('[Directus] Proxy error', error);
    
    // Fallback to direct API call
    try {
      logger.debug('[Directus] Falling back to direct API call...');
      const directUrl = `${DIRECTUS_URL}${endpoint}`;
      
      const response = await fetch(directUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(DIRECTUS_TOKEN ? { Authorization: `Bearer ${DIRECTUS_TOKEN}` } : {}),
        },
        ...options,
      });

      if (!response.ok) {
        let message = 'Failed to fetch data from Directus (direct)';
        let details: unknown = undefined;
        try {
          details = await response.json();
          // @ts-expect-error best-effort
          message = details?.errors?.[0]?.message || message;
        } catch (_e) {
          // ignore
        }
        throw new DirectusFetchError(message, { status: response.status, endpoint, url: directUrl, details });
      }

      return response.json();
    } catch (directError) {
      logger.error('[Directus] Direct call failed', directError);
      throw directError;
    }
  }
};

/**
 * Check if WebP format is supported (cached result)
 */
let webPSupportedCache: boolean | null = null;
const checkWebPSupport = (): boolean => {
  if (webPSupportedCache !== null) return webPSupportedCache;
  
  if (typeof window === 'undefined') {
    webPSupportedCache = false;
    return false;
  }

  // Quick check using canvas
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    webPSupportedCache = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
  } catch {
    webPSupportedCache = false;
  }
  
  return webPSupportedCache || false;
};

/**
 * Get optimized image URL with automatic format detection and responsive parameters
 * 
 * Enhancements:
 * - Automatic WebP format detection when supported
 * - Responsive width parameters based on device pixel ratio
 * - Quality optimization defaults
 * - Caching for constructed URLs
 */
const urlCache = new Map<string, string>();

export const getDirectusAssetUrl = (
  assetId: string | null | undefined, 
  params?: Record<string, string | number | boolean>,
  options?: {
    autoFormat?: boolean; // Auto-detect WebP support
    responsive?: boolean; // Add responsive width based on device pixel ratio
    defaultQuality?: number; // Default quality if not specified
  }
) => {
  // Handle null/undefined/empty values
  if (!assetId) {
    logger.debug('🔍 getDirectusAssetUrl: No assetId provided');
    return '';
  }
  
  // Convert to string for processing
  let assetIdStr = typeof assetId === 'string' ? assetId : String(assetId);
  
  logger.debug('🔍 getDirectusAssetUrl: Processing assetId:', {
    assetId: assetIdStr,
    assetIdType: typeof assetId,
    isString: typeof assetId === 'string',
    isObject: typeof assetId === 'object'
  });
  
  // Handle blob URLs, data URLs, and other non-Directus URLs - return as-is
  if (assetIdStr.startsWith('blob:') || assetIdStr.startsWith('data:') || assetIdStr.startsWith('http://') || assetIdStr.startsWith('https://')) {
    logger.debug('🔍 getDirectusAssetUrl: Detected non-Directus URL (blob/data/http), returning as-is');
    return assetIdStr;
  }
  
  // Handle object case (Directus file object)
  if (typeof assetId === 'object' && assetId !== null) {
    const fileId = (assetId as any)?.directus_files_id || (assetId as any)?.id;
    logger.debug('🔍 getDirectusAssetUrl: Object assetId, extracted fileId:', fileId);
    if (fileId) {
      assetIdStr = String(fileId);
      // Check again if the extracted ID is a blob/data URL
      if (assetIdStr.startsWith('blob:') || assetIdStr.startsWith('data:') || assetIdStr.startsWith('http://') || assetIdStr.startsWith('https://')) {
        logger.debug('🔍 getDirectusAssetUrl: Extracted fileId is a non-Directus URL, returning as-is');
        return assetIdStr;
      }
    } else {
      logger.debug('🔍 getDirectusAssetUrl: No valid fileId found in object');
      return '';
    }
  }
  
  const isAbsolute = /^https?:\/\//i.test(assetIdStr);
  const base = isAbsolute ? assetIdStr : `${DIRECTUS_URL}/assets/${assetIdStr}`;
  
  // Create enhanced params with optimizations
  const enhancedParams: Record<string, string | number | boolean> = { ...params };
  
  // Auto-format detection (WebP when supported)
  if (options?.autoFormat !== false && !enhancedParams.format) {
    const webPSupported = checkWebPSupport();
    if (webPSupported) {
      enhancedParams.format = 'webp';
      logger.debug('✅ WebP supported, using WebP format');
    }
  }
  
  // Responsive width based on device pixel ratio
  if (options?.responsive && typeof window !== 'undefined' && enhancedParams.width) {
    const devicePixelRatio = window.devicePixelRatio || 1;
    const baseWidth = Number(enhancedParams.width);
    if (!isNaN(baseWidth) && devicePixelRatio > 1) {
      // Only adjust if we have a width parameter and device pixel ratio > 1
      const responsiveWidth = Math.round(baseWidth * Math.min(devicePixelRatio, 2)); // Cap at 2x
      enhancedParams.width = responsiveWidth;
      logger.debug('📱 Responsive width adjusted:', { baseWidth, devicePixelRatio, responsiveWidth });
    }
  }
  
  // Default quality if not specified
  if (options?.defaultQuality && !enhancedParams.quality) {
    enhancedParams.quality = options.defaultQuality;
  }
  
  // Create cache key (only if assetIdStr is valid and not a blob/data/external URL)
  // Don't cache blob URLs, data URLs, or external URLs
  let cacheKeyToStore: string | null = null;
  if (assetIdStr && !assetIdStr.startsWith('blob:') && !assetIdStr.startsWith('data:') && !assetIdStr.startsWith('http://') && !assetIdStr.startsWith('https://')) {
    const key: string = `${assetIdStr}_${JSON.stringify(enhancedParams)}`;
    cacheKeyToStore = key;
    if (urlCache.has(key)) {
      return urlCache.get(key)!;
    }
  }
  
  const usp = new URLSearchParams();
  
  // Add all parameters
  for (const [k, v] of Object.entries(enhancedParams)) {
    usp.set(k, String(v));
  }
  
  // Append access token only for Directus-hosted assets (not for external URLs)
  try {
    const directusOrigin = new URL(DIRECTUS_URL).origin;
    const baseOrigin = isAbsolute && base ? new URL(base).origin : directusOrigin;
    const isDirectusHost = baseOrigin === directusOrigin;
    if (isDirectusHost && DIRECTUS_TOKEN && !usp.has('access_token')) {
      usp.set('access_token', DIRECTUS_TOKEN);
    }
  } catch {
    // if URL parsing fails, skip token injection
  }
  
  const query = usp.toString();
  const finalUrl = query ? `${base}?${query}` : base;
  
  // Cache the URL (only if we have a valid cache key and it's not a blob/data URL)
  // Don't cache blob URLs, data URLs, or external URLs as they don't need caching
  if (cacheKeyToStore !== null && !assetIdStr.startsWith('blob:') && !assetIdStr.startsWith('data:') && !assetIdStr.startsWith('http://') && !assetIdStr.startsWith('https://')) {
    urlCache.set(cacheKeyToStore as string, finalUrl);
    
    // Limit cache size to prevent memory issues
    if (urlCache.size > 1000) {
      const firstKey = urlCache.keys().next().value;
      if (firstKey) {
        urlCache.delete(firstKey);
      }
    }
  }
  
  logger.debug('🔍 getDirectusAssetUrl: Final URL constructed:', {
    base,
    query,
    finalUrl,
    DIRECTUS_URL,
    DIRECTUS_TOKEN: DIRECTUS_TOKEN ? 'Present' : 'Missing',
    cached: cacheKeyToStore !== null ? urlCache.has(cacheKeyToStore) : false
  });
  
  return finalUrl;
};

export const buildSrcSet = (assetId: string | null | undefined, widths: number[], opts?: { format?: 'webp' | 'jpg' | 'png'; quality?: number }) => {
  // Handle null/undefined/empty values
  if (!assetId) return '';
  
  const { format, quality = 80 } = opts || {};
  const isAbsolute = /^https?:\/\//i.test(assetId);
  
  // If it's not a Directus asset id or URL, we can't transform -> no srcset
  if (isAbsolute) {
    try {
      const isDirectus = new URL(assetId).origin === new URL(DIRECTUS_URL).origin;
      if (!isDirectus) return '';
    } catch (error) {
      logger.error('❌ Error checking Directus origin in buildSrcSet:', error);
      logger.error('❌ assetId:', assetId);
      logger.error('❌ DIRECTUS_URL:', DIRECTUS_URL);
      return '';
    }
  }
  
  return widths
    .map((w) => {
      const url = getDirectusAssetUrl(assetId, {
        width: w,
        quality,
        ...(format ? { format } : {}),
        fit: 'cover',
      });
      return `${url} ${w}w`;
    })
    .join(', ');
};




