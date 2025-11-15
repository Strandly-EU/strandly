// NOTE: We assume '@/types/payment' exists and exports PaymentError and PaymentErrorType.
// The local definition of PaymentError has been removed to unify types across the app.
import { verifyToken as clerkVerifyToken } from '@clerk/backend';
import type { PaymentError, PaymentErrorType } from '@/types/payment'; 

interface TokenPayload {
  sub: string;
  email?: string;
  role?: string;
  sid?: string;
  [key: string]: unknown;
}

export interface UserToken {
  id: string;
  email?: string;
  role: string;
  sessionId?: string;
}

export async function verifyToken(token: string): Promise<UserToken> {
  try {
    const payload = await clerkVerifyToken(token, {
      // NOTE: process.env.CLERK_SECRET_KEY is included here as per your request,
      // confirming this function runs in a trusted server environment.
      secretKey: process.env.CLERK_SECRET_KEY || '',
    }) as TokenPayload;

    const userId = payload.sub;

    if (!userId) {
      throw new Error('Invalid token: No user ID found');
    }

    return {
      id: userId,
      email: payload.email,
      role: payload.role || 'user',
      sessionId: payload.sid,
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.warn('Token verification failed:', errorMessage);
    throw new Error('Invalid or expired token');
  }
}

// Local type for mapping the Stripe response structure, ensuring the 'type' property
// adheres to the imported 'PaymentErrorType' to prevent conflicts.
interface MappedPaymentError {
  code: string; 
  userMessage: string;
  type: PaymentErrorType; 
  retryable: boolean;
}


export function parsePaymentError(error: unknown): PaymentError {
  // Handle Stripe errors
  if (typeof error === 'object' && error !== null) {
    const stripeError = error as {
      type?: string;
      code?: string;
      message?: string;
      decline_code?: string;
    };

    // Common Stripe error codes
    const errorMap: Record<string, MappedPaymentError> = {
      'card_declined': {
        code: 'card_declined',
        userMessage: 'Your card was declined. Please try another payment method.',
        // FIX: Add type assertion to resolve TS2322 errors
        type: 'card_error' as PaymentErrorType, 
        retryable: false
      },
      'expired_card': {
        code: 'expired_card',
        userMessage: 'Your card has expired. Please try another payment method.',
        // FIX: Add type assertion
        type: 'card_error' as PaymentErrorType, 
        retryable: false
      },
      'insufficient_funds': {
        code: 'insufficient_funds',
        userMessage: 'Insufficient funds. Please try another payment method.',
        // FIX: Add type assertion
        type: 'card_error' as PaymentErrorType, 
        retryable: false
      },
      'authentication_required': {
        code: 'authentication_required',
        userMessage: 'Authentication required. Please verify your payment method.',
        // FIX: Add type assertion
        type: 'authentication_error' as PaymentErrorType,
        retryable: true
      },
      'processing_error': {
        code: 'processing_error',
        userMessage: 'An error occurred while processing your payment. Please try again.',
        // FIX: Add type assertion
        type: 'api_error' as PaymentErrorType,
        retryable: true
      }
    };

    const errorCode = stripeError.code || stripeError.decline_code || 'processing_error';
    const mappedError = errorMap[errorCode] || {
      code: 'processing_error',
      userMessage: 'An error occurred while processing your payment. Please try again.',
      type: 'api_error' as PaymentErrorType, // Type assertion
      retryable: true
    };

    return {
      code: mappedError.code,
      message: stripeError.message || 'Payment processing failed',
      userMessage: mappedError.userMessage,
      type: mappedError.type,
      retryable: mappedError.retryable
    } as PaymentError; // Assert return type as the canonical PaymentError
  }

  // Handle string errors
  if (typeof error === 'string') {
    return {
      code: 'validation_error',
      message: error,
      userMessage: error,
      type: 'validation_error' as PaymentErrorType, // Type assertion
      retryable: false
    } as PaymentError;
  }

  // Handle Error objects
  if (error instanceof Error) {
    return {
      code: 'api_error',
      message: error.message,
      userMessage: 'An unexpected error occurred. Please try again later.',
      type: 'api_error' as PaymentErrorType, // Type assertion
      retryable: true
    } as PaymentError;
  }

  // Default fallback
  return {
    code: 'unknown_error',
    message: 'An unknown error occurred',
    userMessage: 'An unexpected error occurred. Please try again later.',
    type: 'api_error' as PaymentErrorType, // Type assertion
    retryable: true
  } as PaymentError;
}


export default {
  verifyToken,
  parsePaymentError,
};