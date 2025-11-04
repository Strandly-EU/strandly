/**
 * Clerk Key Validation Utility
 * 
 * Validates Clerk publishable keys and ensures they match the current environment.
 * Based on Clerk documentation: Production keys (pk_live_...) only work on production domains.
 */

export interface ClerkKeyValidationResult {
  isValid: boolean;
  keyType: 'production' | 'test' | 'unknown';
  environment: 'localhost' | 'production' | 'unknown';
  isCompatible: boolean;
  error?: string;
  suggestion?: string;
}

/**
 * Validates a Clerk publishable key format
 */
export function validateClerkKeyFormat(key: string | undefined): {
  isValid: boolean;
  keyType: 'production' | 'test' | 'unknown';
} {
  if (!key) {
    return { isValid: false, keyType: 'unknown' };
  }

  if (key.startsWith('pk_live_')) {
    return { isValid: true, keyType: 'production' };
  }

  if (key.startsWith('pk_test_')) {
    return { isValid: true, keyType: 'test' };
  }

  return { isValid: false, keyType: 'unknown' };
}

/**
 * Detects the current environment (localhost vs production)
 */
export function detectEnvironment(): 'localhost' | 'production' | 'unknown' {
  if (typeof window === 'undefined') {
    return 'unknown';
  }

  const hostname = window.location.hostname;
  
  // Check for localhost variants
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname.includes('.local') ||
    hostname === '0.0.0.0'
  ) {
    return 'localhost';
  }

  // Check for production domains
  if (
    hostname.includes('strandlyeu.com') ||
    hostname.includes('vercel.app') ||
    hostname.includes('netlify.app')
  ) {
    return 'production';
  }

  // Default to unknown for ngrok and other tunneling services
  return 'unknown';
}

/**
 * Validates Clerk key compatibility with current environment
 * Based on Clerk best practices: Production keys only work on production domains
 */
export function validateClerkKey(
  key: string | undefined
): ClerkKeyValidationResult {
  const { isValid, keyType } = validateClerkKeyFormat(key);
  const environment = detectEnvironment();

  if (!key) {
    return {
      isValid: false,
      keyType: 'unknown',
      environment,
      isCompatible: false,
      error: 'Clerk publishable key is missing',
      suggestion: 'Add VITE_CLERK_PUBLISHABLE_KEY to your .env.local file',
    };
  }

  if (!isValid) {
    return {
      isValid: false,
      keyType: 'unknown',
      environment,
      isCompatible: false,
      error: 'Invalid Clerk publishable key format',
      suggestion: 'Key should start with pk_test_ (development) or pk_live_ (production)',
    };
  }

  // Check compatibility: Production keys don't work on localhost
  const isCompatible =
    (keyType === 'production' && environment === 'production') ||
    (keyType === 'test' && environment === 'localhost') ||
    environment === 'unknown'; // Allow unknown environments (ngrok, etc.)

  let error: string | undefined;
  let suggestion: string | undefined;

  if (!isCompatible) {
    if (keyType === 'production' && environment === 'localhost') {
      error = 'Production Clerk keys only work on production domains (strandlyeu.com)';
      suggestion =
        'Create .env.local with a test key: VITE_CLERK_PUBLISHABLE_KEY=pk_test_...\n' +
        'Get your test key from: https://dashboard.clerk.com → Development app → API Keys';
    } else if (keyType === 'test' && environment === 'production') {
      error = 'Test Clerk keys should not be used in production';
      suggestion =
        'Update your environment variables to use a production key: pk_live_...';
    }
  }

  return {
    isValid,
    keyType,
    environment,
    isCompatible,
    error,
    suggestion,
  };
}

/**
 * Get user-friendly error message for Clerk key issues
 */
export function getClerkKeyErrorMessage(validation: ClerkKeyValidationResult): string {
  if (validation.isCompatible) {
    return '';
  }

  const messages: string[] = [];

  if (validation.keyType === 'production' && validation.environment === 'localhost') {
    messages.push('❌ Production Clerk key detected on localhost!');
    messages.push('');
    messages.push('Production keys (pk_live_...) only work on strandlyeu.com domains.');
    messages.push('They cannot be used on localhost or 127.0.0.1.');
    messages.push('');
    messages.push('💡 Solution:');
    messages.push('1. Go to https://dashboard.clerk.com');
    messages.push('2. Select your Development application (not Production)');
    messages.push('3. Navigate to API Keys');
    messages.push('4. Copy the Publishable Key (starts with pk_test_...)');
    messages.push('5. Create or update .env.local:');
    messages.push('   VITE_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE');
    messages.push('6. Restart your dev server');
  } else if (validation.error) {
    messages.push(`❌ ${validation.error}`);
    if (validation.suggestion) {
      messages.push('');
      messages.push(`💡 ${validation.suggestion}`);
    }
  }

  return messages.join('\n');
}



