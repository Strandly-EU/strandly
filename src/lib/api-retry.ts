import { logger } from '@/utils/logger';

// Enhanced API retry mechanism with exponential backoff
interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  retryCondition?: (error: any) => boolean;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
  retryCondition: (error) => {
    // Retry on network errors, rate limiting, and server errors
    return error?.status >= 500 || 
           error?.status === 429 || 
           error?.code === 'NETWORK_ERROR' ||
           error?.message?.includes('Failed to fetch');
  }
};

export async function withRetry<T>(
  apiCall: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const config = { ...DEFAULT_OPTIONS, ...options };
  let lastError: any;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      logger.debug(`🔄 API call attempt ${attempt + 1}/${config.maxRetries + 1}`);
      const result = await apiCall();
      
      if (attempt > 0) {
        logger.debug(`✅ API call succeeded on attempt ${attempt + 1}`);
      }
      
      return result;
    } catch (error: any) {
      lastError = error;
      
      logger.warn(`⚠️ API call attempt ${attempt + 1} failed:`, {
        status: error?.status,
        message: error?.message,
        code: error?.code
      });

      // Don't retry if it's the last attempt or if retry condition is not met
      if (attempt === config.maxRetries || !config.retryCondition(error)) {
        break;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        config.baseDelay * Math.pow(config.backoffMultiplier, attempt),
        config.maxDelay
      );

      logger.debug(`⏳ Waiting ${delay}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  logger.error(`❌ API call failed after ${config.maxRetries + 1} attempts:`, lastError);
  throw lastError;
}

// Specific retry functions for common API operations
export async function retryUserProfileCall<T>(
  apiCall: () => Promise<T>
): Promise<T> {
  return withRetry(apiCall, {
    maxRetries: 3,
    baseDelay: 2000, // 2 seconds for user profile calls
    retryCondition: (error) => {
      return error?.status === 429 || 
             error?.status >= 500 || 
             error?.message?.includes('Failed to fetch');
    }
  });
}

export async function retryImageUpload<T>(
  apiCall: () => Promise<T>
): Promise<T> {
  return withRetry(apiCall, {
    maxRetries: 5, // More retries for image uploads
    baseDelay: 3000, // 3 seconds for image uploads
    maxDelay: 30000, // 30 seconds max delay
    retryCondition: (error) => {
      return error?.status === 429 || 
             error?.status >= 500 || 
             error?.message?.includes('Failed to fetch') ||
             error?.message?.includes('upload');
    }
  });
}

export async function retryStylistDataCall<T>(
  apiCall: () => Promise<T>
): Promise<T> {
  return withRetry(apiCall, {
    maxRetries: 2,
    baseDelay: 1500, // 1.5 seconds for stylist data calls
    retryCondition: (error) => {
      return error?.status === 429 || 
             error?.status >= 500 || 
             error?.message?.includes('Failed to fetch');
    }
  });
}
