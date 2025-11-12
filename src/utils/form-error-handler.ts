/**
 * Form error handling utilities
 */

import { logger } from './logger';

export interface FormError {
  field?: string;
  message: string;
  code?: string;
  retryable?: boolean;
}

/**
 * Parse error from API response
 */
export function parseApiError(error: any): FormError {
  // Directus error format
  if (error?.response?.data?.errors) {
    const directusError = error.response.data.errors[0];
    return {
      message: directusError.message || 'An error occurred',
      code: directusError.extensions?.code,
      retryable: error.response.status >= 500
    };
  }

  // Standard error object
  if (error?.message) {
    return {
      message: error.message,
      code: error.code,
      retryable: error.status >= 500 || error.code === 'NETWORK_ERROR'
    };
  }

  // String error
  if (typeof error === 'string') {
    return {
      message: error,
      retryable: false
    };
  }

  // Unknown error
  return {
    message: 'An unexpected error occurred. Please try again.',
    retryable: false
  };
}

/**
 * Get user-friendly error message
 */
export function getUserFriendlyError(error: FormError): string {
  const { message, code } = error;

  // Network errors
  if (code === 'NETWORK_ERROR' || message.includes('fetch')) {
    return 'Network error. Please check your connection and try again.';
  }

  // Validation errors
  if (code === 'VALIDATION_ERROR' || message.includes('validation')) {
    return 'Please check your input and try again.';
  }

  // Permission errors
  if (code === 'FORBIDDEN' || message.includes('permission')) {
    return 'You do not have permission to perform this action.';
  }

  // Not found errors
  if (code === 'NOT_FOUND' || message.includes('not found')) {
    return 'The requested resource was not found.';
  }

  // Rate limiting
  if (code === 'RATE_LIMIT' || message.includes('rate limit')) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  // Default
  return message || 'An error occurred. Please try again.';
}

/**
 * Log error with context
 */
export function logFormError(
  context: string,
  error: any,
  additionalData?: Record<string, any>
): void {
  const parsedError = parseApiError(error);
  
  logger.error(`Form error in ${context}:`, {
    error: parsedError,
    originalError: error,
    ...additionalData
  });
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: any): boolean {
  const parsed = parseApiError(error);
  return parsed.retryable === true;
}



