import { ClerkProvider } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Appearance } from '@clerk/types';
import { ReactNode } from 'react';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_test_bmF0aW9uYWwtc2VydmFsLTU4LmNsZXJrLmFjY291bnRzLmRldiQ';

console.log('🔑 Clerk publishable key loaded:', PUBLISHABLE_KEY ? 'Yes' : 'No');
console.log('🔑 Clerk publishable key value:', PUBLISHABLE_KEY ? `${PUBLISHABLE_KEY.substring(0, 20)}...` : 'Missing');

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
    borderRadius: '0.75rem',
    spacingUnit: '0.5rem',
  },
  elements: {
    // Primary Button
    formButtonPrimary: {
      backgroundColor: '#6B3F1D',
      color: WARM_BEIGE,
      borderRadius: '0.75rem',
      fontWeight: '600',
      padding: '0.75rem 1.25rem', // Reduced padding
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
      borderRadius: '0.75rem',
      padding: '1.25rem', // Reduced padding
    },
    
    // Input Fields - Warm background with visible borders
    formFieldInput: {
      backgroundColor: WARM_BEIGE,
      border: '5px solid rgba(107, 63, 29, 0.9)',
      borderRadius: '0.75rem',
      color: '#1a0f0a',
      padding: '0.75rem 1rem', // Reduced padding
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
      borderRadius: '0.75rem',
      color: '#1a0f0a',
      padding: '0.75rem 1rem', // Reduced padding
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
      fontSize: '2.5rem',
      marginTop: '1rem',
      marginBottom: '0.01rem',
      letterSpacing: '-0.025em',
      lineHeight: '0.9',
    },
    headerSubtitle: {
      fontFamily: "'Open Sans', sans-serif",
      color: 'rgba(26, 15, 10, 0.7)',
      fontWeight: '400',
      fontSize: '1.05rem',
      lineHeight: '1.5',
      marginBottom: '1rem',
    },
    
    // Footer Links
    footerActionText: {
      color: 'rgba(26, 15, 10, 0.7)',
      fontSize: '0.95rem',
      lineHeight: '1.6',
      marginTop: '1.5rem',
    },
    footerActionLink: {
      color: '#6B3F1D',
      fontWeight: '600',
      textDecoration: 'underline',
      textUnderlineOffset: '3px',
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
      margin: '2rem 0',
    },
    dividerText: {
      color: 'rgba(26, 15, 10, 0.7)',
      fontSize: '0.9rem',
      backgroundColor: '#e7cfb1',
      padding: '0 1rem',
      fontWeight: '500',
    },
    
    // Identity Preview
    identityPreviewText: {
      color: '#1a0f0a',
      fontWeight: '500',
      fontSize: '1rem',
    },
    identityPreviewEditButton: {
      color: '#6B3F1D',
      fontWeight: '600',
      fontSize: '0.9rem',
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
      marginTop: '0.5rem',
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
      borderRadius: '0.75rem',
      padding: '1.25rem', // Reduced padding
      gap: '0.75rem', // Reduced gap a bit
      marginTop: '1.25rem', // Reduced margin
    },
  },
  layout: {
    socialButtonsPlacement: 'top',
    socialButtonsVariant: 'blockButton',
    showOptionalFields: true,
  },
};

interface ClerkProviderWithNavigateProps {
  children: ReactNode;
}

export const ClerkProviderWithNavigate = ({ children }: ClerkProviderWithNavigateProps) => {
  const navigate = useNavigate();

  console.log('🔧 ClerkProvider configuration:', {
    publishableKey: PUBLISHABLE_KEY ? 'Set' : 'Missing',
    signInUrl: '/client/sign-in',
    signUpUrl: '/signup',
    signUpFallbackRedirectUrl: '/onboarding/stylist/personal',
    signInFallbackRedirectUrl: '/stylist/dashboard'
  });

  const handleNavigation = (to: string, replace = false) => {
    console.log(`🧭 Clerk ${replace ? 'routerReplace' : 'routerPush'}:`, to);
    // Handle Clerk's internal routes
    if (to.startsWith('/sign-in/factor-one')) {
      navigate('/client/sign-in', { replace: true });
      return;
    }
    // Handle old sign-in routes
    if (to === '/sign-in') {
      navigate('/client/sign-in', { replace: true });
      return;
    }
    navigate(to, { replace });
   };

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      routerPush={(to) => handleNavigation(to)}
      routerReplace={(to) => handleNavigation(to, true)}
      appearance={strandlyTheme}
      signInUrl="/client/sign-in"
      signUpUrl="/signup"
      signUpFallbackRedirectUrl="/onboarding/stylist/personal"
      signInFallbackRedirectUrl="/stylist/dashboard"
    >
      {children}
    </ClerkProvider>
  );
};