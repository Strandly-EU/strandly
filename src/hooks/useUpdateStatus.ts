import { useState, useCallback } from 'react';
import { useToastSimple } from './use-toast-simple';

type UpdateStatus = 'idle' | 'loading' | 'success' | 'error';

interface UseUpdateStatusOptions {
  onSuccess?: (data?: any) => void;
  onError?: (error: Error) => void;
  retryAttempts?: number;
  retryDelay?: number;
}

export const useUpdateStatus = (options: UseUpdateStatusOptions = {}) => {
  const { onSuccess, onError, retryAttempts = 3, retryDelay = 1000 } = options;
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const { showSuccess, showError } = useToastSimple();

  const executeUpdate = useCallback(async (
    updateFn: () => Promise<any>,
    successMessage?: string,
    errorMessage?: string
  ) => {
    setStatus('loading');
    setError(null);

    try {
      const result = await updateFn();
      setStatus('success');
      setRetryCount(0);
      
      if (successMessage) {
        showSuccess(successMessage);
      }
      
      onSuccess?.(result);
      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      setStatus('error');
      
      if (errorMessage) {
        showError(errorMessage, error.message);
      }
      
      onError?.(error);
      throw error;
    }
  }, [onSuccess, onError, showSuccess, showError]);

  const retry = useCallback(async (
    updateFn: () => Promise<any>,
    successMessage?: string,
    errorMessage?: string
  ) => {
    if (retryCount >= retryAttempts) {
      setError(new Error(`Maximum retry attempts (${retryAttempts}) exceeded`));
      return;
    }

    setRetryCount(prev => prev + 1);
    
    // Add delay before retry
    await new Promise(resolve => setTimeout(resolve, retryDelay * retryCount));
    
    return executeUpdate(updateFn, successMessage, errorMessage);
  }, [retryCount, retryAttempts, retryDelay, executeUpdate]);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
    setRetryCount(0);
  }, []);

  const isIdle = status === 'idle';
  const isLoading = status === 'loading';
  const isSuccess = status === 'success';
  const isError = status === 'error';
  const canRetry = isError && retryCount < retryAttempts;

  return {
    status,
    error,
    retryCount,
    isIdle,
    isLoading,
    isSuccess,
    isError,
    canRetry,
    executeUpdate,
    retry,
    reset
  };
};

interface OptimisticUpdateOptions<T> {
  onSuccess?: (data: T) => void;
  onError?: (error: Error, originalData: T) => void;
  rollbackOnError?: boolean;
}

export const useOptimisticUpdate = <T>(
  initialData: T,
  options: OptimisticUpdateOptions<T> = {}
) => {
  const { onSuccess, onError, rollbackOnError = true } = options;
  const [data, setData] = useState<T>(initialData);
  const [originalData, setOriginalData] = useState<T>(initialData);
  const updateStatus = useUpdateStatus({
    onSuccess: (result) => {
      setOriginalData(result);
      onSuccess?.(result);
    },
    onError: (error) => {
      if (rollbackOnError) {
        setData(originalData);
      }
      onError?.(error, originalData);
    }
  });

  const updateData = useCallback(async (
    updateFn: (currentData: T) => Promise<T>,
    optimisticUpdate?: (currentData: T) => T
  ) => {
    // Store original data for potential rollback
    setOriginalData(data);
    
    // Apply optimistic update if provided
    if (optimisticUpdate) {
      setData(optimisticUpdate(data));
    }

    try {
      const result = await updateFn(data);
      setData(result);
      updateStatus.executeUpdate(async () => result);
      return result;
    } catch (error) {
      // Rollback on error if enabled
      if (rollbackOnError) {
        setData(originalData);
      }
      throw error;
    }
  }, [data, originalData, updateStatus, rollbackOnError]);

  return {
    data,
    updateData,
    ...updateStatus
  };
};
