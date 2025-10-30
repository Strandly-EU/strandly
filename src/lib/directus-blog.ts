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
// Avoid exposing tokens in the browser bundle. Only use token on the server.
const IS_BROWSER = typeof window !== 'undefined';
const DIRECTUS_TOKEN = IS_BROWSER ? '' : (import.meta.env.VITE_DIRECTUS_TOKEN || '');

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
  // Use server-side proxy to avoid CORS issues
  let proxyUrl = `/api${endpoint}`;
  // Only inject token server-side; never add it client-side where it would leak
  if (DIRECTUS_TOKEN) {
    try {
      const baseOrigin = typeof window !== 'undefined' && window.location?.origin 
        ? window.location.origin 
        : 'http://localhost:8083';
      const url = new URL(proxyUrl, baseOrigin);
      // Intentionally do not append access_token to avoid public exposure
      proxyUrl = url.pathname + url.search;
    } catch (error) {
      logger.error('❌ Error constructing URL in directus-blog:', error);
      // noop
    }
  }
  if (import.meta.env.DEV) {
    logger.debug('[Directus] Proxy request →', proxyUrl);
  }
  
  try {
    const response = await fetch(proxyUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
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
      throw new DirectusFetchError(message, { status: response.status, endpoint, url: proxyUrl, details });
    }

    return response.json();
  } catch (error) {
    logger.error('[Directus] Proxy error', error);
    
    // Fallback to direct API call
    try {
      logger.debug('[Directus] Falling back to direct API call...');
      let directUrl = `${DIRECTUS_URL}${endpoint}`;
      if (DIRECTUS_TOKEN) {
        try {
          const url = new URL(directUrl);
          // Server-only token; do not append in client-rendered URLs
          directUrl = url.toString();
        } catch (error) {
          logger.error('❌ Error constructing direct URL in directus-blog:', error);
          logger.error('❌ DIRECTUS_URL:', DIRECTUS_URL);
          logger.error('❌ endpoint:', endpoint);
          // noop
        }
      }
      
      const response = await fetch(directUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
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

export const getDirectusAssetUrl = (assetId: string | null | undefined, params?: Record<string, string | number | boolean>) => {
  // Handle null/undefined/empty values
  if (!assetId) {
    logger.debug('🔍 getDirectusAssetUrl: No assetId provided');
    return '';
  }
  
  logger.debug('🔍 getDirectusAssetUrl: Processing assetId:', {
    assetId,
    assetIdType: typeof assetId,
    isString: typeof assetId === 'string',
    isObject: typeof assetId === 'object'
  });
  
  // Handle object case (Directus file object)
  if (typeof assetId === 'object' && assetId !== null) {
    const fileId = (assetId as any)?.directus_files_id || (assetId as any)?.id;
    logger.debug('🔍 getDirectusAssetUrl: Object assetId, extracted fileId:', fileId);
    if (fileId) {
      assetId = fileId;
    } else {
      logger.debug('🔍 getDirectusAssetUrl: No valid fileId found in object');
      return '';
    }
  }
  
  const isAbsolute = assetId ? /^https?:\/\//i.test(assetId) : false;
  const base = isAbsolute ? assetId : `${DIRECTUS_URL}/assets/${assetId}`;
  const usp = new URLSearchParams();
  
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      usp.set(k, String(v));
    }
  }
  
  // Append access token only for Directus-hosted assets server-side (not for external URLs)
  try {
    const directusOrigin = new URL(DIRECTUS_URL).origin;
    const baseOrigin = isAbsolute && base ? new URL(base).origin : directusOrigin;
    const isDirectusHost = baseOrigin === directusOrigin;
    if (!IS_BROWSER && isDirectusHost && DIRECTUS_TOKEN && !usp.has('access_token')) {
      usp.set('access_token', DIRECTUS_TOKEN);
    }
  } catch {
    // if URL parsing fails, skip token injection
  }
  
  const query = usp.toString();
  const finalUrl = query ? `${base}?${query}` : base;
  
  logger.debug('🔍 getDirectusAssetUrl: Final URL constructed:', {
    base,
    query,
    finalUrl,
    DIRECTUS_URL,
    DIRECTUS_TOKEN: DIRECTUS_TOKEN ? 'Present' : 'Missing'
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




