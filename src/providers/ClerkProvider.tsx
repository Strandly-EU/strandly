import { ClerkProvider } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Appearance } from '@clerk/types';
import { ReactNode, useEffect, useState } from 'react';
import { validateClerkKey, getClerkKeyErrorMessage } from '@/utils/clerk-key-validator';

// Get publishable key from environment variable
// In production, this must be set to a production key (pk_live_...)
// In development, use a test key (pk_test_...)
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error(
    'VITE_CLERK_PUBLISHABLE_KEY is required. ' +
    'Please set it in your environment variables. ' +
    'Get your key from https://dashboard.clerk.com'
  );
}

// Validate key format
const isValidKey = PUBLISHABLE_KEY.startsWith('pk_test_') || PUBLISHABLE_KEY.startsWith('pk_live_');
if (!isValidKey) {
  console.warn(
    '⚠️ Clerk publishable key format may be incorrect. ' +
    'Expected key to start with "pk_test_" (development) or "pk_live_" (production).'
  );
}


const WARM_BEIGE = '#e7cfb1';

const strandlyTheme: Appearance = {
  variables: {
    // Primary Strandly Colors
    colorPrimary: '#6B3F1D',
    colorBackground: '#e7cfb1',
    colorText: '#1a0f0a',
    colorTextSecondary: 'rgba(26, 15, 10, 0.7)',
    
    // Input Styling - Warm background for better UX
    colorInputBackground: WARM_BEIGE,
    colorInputText: '#1a0f0a',
    
    // Border and Focus - More visible borders
    colorBorder: 'rgba(107, 63, 29, 0.5)',
    colorDanger: '#dc2626',
    colorSuccess: '#16a34a',
    
    // Typography
    fontFamily: "'Open Sans', sans-serif",
    fontFamilyButtons: "'Open Sans', sans-serif",
    
    // Spacing and Sizing - Better spacing
    borderRadius: '0.5rem',
    spacingUnit: '0.5rem',
  },
  elements: {
    // Primary Button
    formButtonPrimary: {
      backgroundColor: '#6B3F1D',
      color: WARM_BEIGE,
      borderRadius: '0.5rem',
      fontWeight: '600',
      padding: '0.5rem 1.05rem', // Reduced padding
      fontSize: '1.1rem',
      transition: 'all 0.3s ease-in-out',
      boxShadow: '0 2px 8px rgba(107, 63, 29, 0.2)',
      '&:hover': {
        backgroundColor: '#5a3518',
        transform: 'translateY(-2px)',
        boxShadow: '0 6px 20px rgba(107, 63, 29, 0.3)',
      },
      '&:focus': {
        boxShadow: '0 0 0 4px rgba(107, 63, 29, 0.2)',
      },
    },
    
    // Card Container
    card: {
      backgroundColor: WARM_BEIGE,
      boxShadow: 'none',
      border: 'none',
    },
    
    // Input Fields - Warm background with visible borders
    formFieldInput: {
      backgroundColor: WARM_BEIGE,
      border: '5px solid rgba(107, 63, 29, 0.9)',
      borderRadius: '0.5rem',
      color: '#1a0f0a',
      padding: '0.5rem 1.05rem', // Reduced padding
      fontSize: '1rem',
      fontWeight: '400',
      transition: 'all 0.3s ease-in-out',
      boxShadow: '0 1px 3px rgba(107, 63, 29, 0.1)',
      '&:focus': {
        borderColor: '#6B3F1D',
        boxShadow: '0 0 0 4px rgba(107, 63, 29, 0.15), 0 2px 8px rgba(107, 63, 29, 0.2)',
        outline: 'none',
        backgroundColor: WARM_BEIGE,
      },
      '&::placeholder': {
        color: 'rgba(107, 63, 29, 0.6)',
        fontWeight: '400',
      },
    },
    
    // Field Labels
    formFieldLabel: {
      color: '#1a0f0a',
      fontWeight: '600',
      fontSize: '0.95rem',
      marginBottom: '0.01rem',
      display: 'block',
      letterSpacing: '0.025em',
    },

    // Social Buttons
    socialButtonsBlockButton: {
      backgroundColor: WARM_BEIGE,
      border: '2px solid rgba(107, 63, 29, 0.5)',
      borderRadius: '0.5rem',
      color: '#1a0f0a',
      padding: '0.5rem 1.05rem', // Reduced padding
      fontSize: '1rem',
      fontWeight: '500',
      transition: 'all 0.3s ease-in-out',
      boxShadow: '0 1px 3px rgba(107, 63, 29, 0.1)',
      '&:hover': {
        backgroundColor: '#f0e8d8',
        borderColor: 'rgba(107, 63, 29, 0.7)',
        transform: 'translateY(-1px)',
        boxShadow: '0 4px 12px rgba(107, 63, 29, 0.2)',
      },
    },
    
    // Headers
    headerTitle: {
      fontFamily: "'Prata', serif",
      color: '#1a0f0a',
      fontWeight: '500',
      fontSize: '2rem',
      marginTop: '2rem',
      marginBottom: '0.01rem',
      letterSpacing: '-0.025em',
      lineHeight: '0.9',
    },
    headerSubtitle: {
      fontFamily: "'Open Sans', sans-serif",
      color: 'rgba(26, 15, 10, 0.7)',
      fontWeight: '400',
      fontSize: '0.95rem',
      lineHeight: '1.55',
      marginBottom: '1rem',
    },
    
    // Footer Links
    footerActionText: {
      color: 'rgba(26, 15, 10, 0.7)',
      fontSize: '0.95rem',
      lineHeight: '1.05',
    },
    footerActionLink: {
      color: '#6B3F1D',
      fontWeight: '600',
      textUnderlineOffset: '1px',
      transition: 'all 0.2s ease-in-out',
      '&:hover': {
        color: '#5a3518',
        textUnderlineOffset: '2px',
      },
    },
    
    // Dividers
    dividerLine: {
      backgroundColor: 'rgba(107, 63, 29, 0.4)',
      height: '1px',
      margin: '1rem 0',
    },
    dividerText: {
      color: 'rgba(26, 15, 10, 0.7)',
      fontSize: '0.9rem',
      backgroundColor: '#e7cfb1',
      padding: '0 0.01rem',
      fontWeight: '500',  lineHeight: '1.05',  marginBottom: '0.01rem',
    },
    
    // Identity Preview
    identityPreviewText: {
      color: '#1a0f0a',
      fontWeight: '500',
      fontSize: '1rem',
      lineHeight: '1.05',
      marginBottom: '0.01rem',
    },
    identityPreviewEditButton: {
      color: '#6B3F1D',
      fontWeight: '600',
      fontSize: '0.9rem',
      lineHeight: '1.05',
      marginBottom: '0.01rem',
      transition: 'all 0.2s ease-in-out',
      '&:hover': {
        color: '#5a3518',
      },
    },
    
    // Error States
    formFieldErrorText: {
      color: '#dc2626',
      fontSize: '0.9rem',
      fontWeight: '500',
      marginTop: '0.01rem',
      lineHeight: '1.05',
      marginBottom: '0.01rem',
      display: 'block',
    },
    
    // Loading States
    spinner: {
      color: '#6B3F1D',
    },
    
    // Form Container
    form: {
      display: 'flex',
      flexDirection: 'column',
      margin: '1.25rem',
      gap: '1.25rem', // Reduced gap a bit
    },
    
    // Form Field Container
    formField: {
      marginBottom: '0.5rem', // Reduced margin
    },
    
    // Social Buttons Container
    socialButtonsBlock: {
      display: 'flex',
      flexDirection: 'column',
      border: '5px solid rgba(107, 63, 29, 0.9)',
      borderRadius: '0.5rem',
      padding: '0.25rem', // Reduced padding
      gap: '0.05rem', // Reduced gap a bit
      marginTop: '1.25rem', // Reduced margin
    },
  },
  layout: {
    socialButtonsPlacement: 'bottom',
    socialButtonsVariant: 'blockButton',
    showOptionalFields: true,
  },
};

interface ClerkProviderWithNavigateProps {
  children: ReactNode;
}

export const ClerkProviderWithNavigate = ({ children }: ClerkProviderWithNavigateProps) => {
  const navigate = useNavigate();
  const [keyValidation, setKeyValidation] = useState(() => validateClerkKey(PUBLISHABLE_KEY));

  // Validate key on mount and when key changes
  useEffect(() => {
    const validation = validateClerkKey(PUBLISHABLE_KEY);
    setKeyValidation(validation);

    // Log validation results
    if (!validation.isCompatible) {
      const errorMessage = getClerkKeyErrorMessage(validation);
      console.error(errorMessage);
    } else if (validation.keyType === 'production') {
      console.log('✅ Clerk Production Mode: Using production key');
    } else if (validation.keyType === 'test') {
      console.warn('⚠️ Clerk Development Mode: Using test key - "Development mode" badge will appear');
    }
  }, [PUBLISHABLE_KEY]);

  const handleNavigation = (to: string, replace = false) => {
    // Handle Clerk's internal routes
    if (to.startsWith('/sign-in/factor-one')) {
      navigate('/sign-in', { replace: true });
      return;
    }
    // Handle old sign-in routes
    if (to === '/sign-in') {
      navigate('/sign-in', { replace: true });
      return;
    }
    navigate(to, { replace });
   };

  // Show error banner if key is incompatible with environment
  const showErrorBanner = !keyValidation.isCompatible && keyValidation.environment === 'localhost';

  return (
    <>
      {showErrorBanner && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            backgroundColor: '#dc2626',
            color: 'white',
            padding: '12px 16px',
            zIndex: 10000,
            fontSize: '14px',
            lineHeight: '1.5',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          }}
        >
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <strong>⚠️ Clerk Configuration Error</strong>
            <div style={{ marginTop: '8px', fontSize: '13px' }}>
              {keyValidation.error}
            </div>
            <div style={{ marginTop: '8px', fontSize: '12px', opacity: 0.9 }}>
              {keyValidation.suggestion?.split('\n').map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      )}
      <ClerkProvider
        publishableKey={PUBLISHABLE_KEY}
        // Force ClerkJS to load from official CDN to avoid custom domain DNS issues
        clerkJSUrl="https://cdn.jsdelivr.net/npm/@clerk/clerk-js@latest/dist/clerk.browser.js"
        routerPush={(to) => handleNavigation(to)}
        routerReplace={(to) => handleNavigation(to, true)}
        appearance={strandlyTheme}
        signInUrl="/sign-in"
        signUpUrl="/signup"
        signUpFallbackRedirectUrl="/discovery"
        signInFallbackRedirectUrl="/discovery"
      >
        {children}
      </ClerkProvider>
    </>
  );
};