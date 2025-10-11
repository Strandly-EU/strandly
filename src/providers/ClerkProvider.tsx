import { ClerkProvider } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Appearance } from '@clerk/types';
import { ReactNode } from 'react';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_test_bmF0aW9uYWwtc2VydmFsLTU4LmNsZXJrLmFjY291bnRzLmRldiQ';

console.log('🔑 Clerk publishable key loaded:', PUBLISHABLE_KEY ? 'Yes' : 'No');
console.log('🔑 Clerk publishable key value:', PUBLISHABLE_KEY ? `${PUBLISHABLE_KEY.substring(0, 20)}...` : 'Missing');

const strandlyTheme: Appearance = {
  variables: {
    colorPrimary: '#6B3F1D',
    colorBackground: '#e7cfb1',
    colorText: '#1a0f0a',
    colorInputBackground: '#e7cfb1',
    colorInputText: '#1a0f0a',
    colorBorder: 'rgba(107, 63, 29, 0.3)',
    fontFamily: "'Open Sans', sans-serif",
    fontFamilyButtons: "'Open Sans', sans-serif",
  },
  elements: {
    formButtonPrimary: {
      backgroundColor: '#6B3F1D',
      color: '#ffffff',
      '&:hover': {
        backgroundColor: '#5a3518',
      },
    },
    card: {
      backgroundColor: '#e7cfb1',
      boxShadow: 'none',
      border: '1px solid rgba(107, 63, 29, 0.3)',
    },
    formFieldInput: {
      backgroundColor: '#e7cfb1',
      borderColor: 'rgba(107, 63, 29, 0.3)',
      '&:focus': {
        borderColor: '#6B3F1D',
        boxShadow: 'rgba(107, 63, 29, 0.3)',
      },
    },
    headerTitle: {
      fontFamily: "'Prata', serif",
    },
    headerSubtitle: {
      fontFamily: "'Open Sans', sans-serif",
    },
  },
  layout: {
    socialButtonsPlacement: 'bottom',
    socialButtonsVariant: 'iconButton',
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
    signUpUrl: '/sign-up',
    signUpFallbackRedirectUrl: '/onboarding/stylist/complete',
    signInFallbackRedirectUrl: '/'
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
      signUpUrl="/sign-up"
      signUpFallbackRedirectUrl="/stylist/dashboard"
      signInFallbackRedirectUrl="/stylist/dashboard"
    >
      {children}
    </ClerkProvider>
  );
};