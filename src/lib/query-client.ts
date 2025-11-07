import { QueryClient } from '@tanstack/react-query';
import { logger } from '@/utils/logger';

/**
 * Centralized QueryClient configuration for the application
 * This ensures consistent state management behavior across the app
 */
export const createQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Retry logic: Don't retry on authentication/permission errors
        retry: (failureCount, error: any) => {
          // Don't retry on authentication errors
          if (
            error?.message?.includes('Authentication') ||
            error?.message?.includes('permission') ||
            error?.message?.includes('Unauthorized') ||
            error?.message?.includes('Forbidden') ||
            error?.status === 401 ||
            error?.status === 403
          ) {
            logger.warn('Query failed with auth error, not retrying:', error);
            return false;
          }
          
          // Retry up to 3 times for other errors
          return failureCount < 3;
        },
        
        // Exponential backoff for retries
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        
        // Cache configuration
        staleTime: 5 * 60 * 1000, // 5 minutes - data is considered fresh for 5 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime) - unused data is garbage collected after 10 minutes
        
        // Refetch behavior
        refetchOnWindowFocus: false, // Don't refetch when window regains focus (better UX)
        refetchOnReconnect: true, // Refetch when network reconnects
        refetchOnMount: true, // Refetch when component mounts (if data is stale)
        
        // Error handling
        onError: (error: any) => {
          logger.error('Query error:', error);
        },
      },
      mutations: {
        // Retry logic for mutations
        retry: (failureCount, error: any) => {
          // Don't retry on authentication/permission errors
          if (
            error?.message?.includes('Authentication') ||
            error?.message?.includes('permission') ||
            error?.message?.includes('Unauthorized') ||
            error?.message?.includes('Forbidden') ||
            error?.status === 401 ||
            error?.status === 403
          ) {
            logger.warn('Mutation failed with auth error, not retrying:', error);
            return false;
          }
          
          // Retry mutations up to 2 times (less than queries since mutations are more critical)
          return failureCount < 2;
        },
        
        // Exponential backoff for mutation retries
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        
        // Error handling
        onError: (error: any) => {
          logger.error('Mutation error:', error);
        },
      },
    },
  });
};

// Export a singleton instance for use across the app
export const queryClient = createQueryClient();

