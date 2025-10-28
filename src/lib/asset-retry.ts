import { logger } from '@/utils/logger';

// Asset retry mechanism for handling 429 errors on static assets
interface AssetRetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
}

const DEFAULT_ASSET_OPTIONS: Required<AssetRetryOptions> = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
};

// Retry mechanism for asset loading
export async function retryAssetLoad<T>(
  assetLoader: () => Promise<T>,
  options: AssetRetryOptions = {}
): Promise<T> {
  const config = { ...DEFAULT_ASSET_OPTIONS, ...options };
  let lastError: any;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      logger.debug(`🔄 Asset load attempt ${attempt + 1}/${config.maxRetries + 1}`);
      const result = await assetLoader();
      
      if (attempt > 0) {
        logger.debug(`✅ Asset loaded successfully on attempt ${attempt + 1}`);
      }
      
      return result;
    } catch (error: any) {
      lastError = error;
      
      // Check if it's a 429 error or network error
      const isRetryableError = 
        error?.status === 429 || 
        error?.message?.includes('429') ||
        error?.message?.includes('Too Many Requests') ||
        error?.message?.includes('Failed to fetch') ||
        error?.code === 'NETWORK_ERROR';

      if (attempt === config.maxRetries || !isRetryableError) {
        break;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        config.baseDelay * Math.pow(config.backoffMultiplier, attempt),
        config.maxDelay
      );

      logger.debug(`⏳ Waiting ${delay}ms before retrying asset load...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  logger.error(`❌ Asset load failed after ${config.maxRetries + 1} attempts:`, lastError);
  throw lastError;
}

// Enhanced script loading with retry
export function loadScriptWithRetry(src: string, options: AssetRetryOptions = {}): Promise<void> {
  return retryAssetLoad(async () => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
      document.head.appendChild(script);
    });
  }, options);
}

// Enhanced stylesheet loading with retry
export function loadStylesheetWithRetry(href: string, options: AssetRetryOptions = {}): Promise<void> {
  return retryAssetLoad(async () => {
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error(`Failed to load stylesheet: ${href}`));
      document.head.appendChild(link);
    });
  }, options);
}

// Check if we're on Render and implement asset retry
export function isRenderEnvironment(): boolean {
  return window.location.hostname.includes('render.com') || 
         window.location.hostname.includes('onrender.com');
}

// Enhanced asset loading for Render environment
export function loadAssetsWithRetry() {
  if (!isRenderEnvironment()) {
    return; // Skip retry mechanism for non-Render environments
  }

  logger.debug('🔄 Render environment detected - enabling asset retry mechanism');

  // Intercept fetch requests for assets only
  const originalFetch = window.fetch;
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    
    // Only retry for static asset requests, not API calls
    const isAssetRequest = url.includes('/assets/') || 
                          url.includes('.js') || 
                          url.includes('.css') ||
                          url.includes('.png') ||
                          url.includes('.jpg') ||
                          url.includes('.jpeg') ||
                          url.includes('.gif') ||
                          url.includes('.svg') ||
                          url.includes('.woff') ||
                          url.includes('.woff2') ||
                          url.includes('.ttf');
    
    // Don't retry API calls or data requests
    const isApiRequest = url.includes('/api/') || 
                        url.includes('/items/') ||
                        url.includes('strandly.onrender.com') ||
                        url.includes('directus');
    
    if (isAssetRequest && !isApiRequest) {
      return retryAssetLoad(async () => {
        const response = await originalFetch(input, init);
        if (!response.ok && response.status === 429) {
          const error = new Error(`Asset load failed: ${response.status}`);
          (error as any).status = response.status;
          throw error;
        }
        return response;
      }, { maxRetries: 2, baseDelay: 2000 });
    }
    
    return originalFetch(input, init);
  };
}

// Initialize asset retry on page load
if (typeof window !== 'undefined') {
  loadAssetsWithRetry();
}
