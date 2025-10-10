import { ClerkProvider } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Appearance } from '@clerk/types';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  console.error('❌ Missing Clerk publishable key. Check your environment variables.');
  throw new Error('Missing Clerk publishable key.');
}

console.log('🔑 Clerk publishable key loaded:', PUBLISHABLE_KEY ? 'Yes' : 'No');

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

export const ClerkProviderWithNavigate = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();

  console.log('🔧 ClerkProvider configuration:', {
    publishableKey: PUBLISHABLE_KEY ? 'Set' : 'Missing',
    signInUrl: '/sign-in',
    signUpUrl: '/sign-up',
    signUpFallbackRedirectUrl: '/onboarding/stylist/complete',
    signInFallbackRedirectUrl: '/'
  });

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      routerPush={(to: string) => {
        console.log('🧭 Clerk routerPush:', to);
        // Handle Clerk's internal routes
        if (to.startsWith('/sign-in/factor-one')) {
          navigate('/sign-in', { replace: true });
          return;
        }
        navigate(to);
      }}
      routerReplace={(to: string) => {
        console.log('🧭 Clerk routerReplace:', to);
        // Handle Clerk's internal routes
        if (to.startsWith('/sign-in/factor-one')) {
          navigate('/sign-in', { replace: true });
          return;
        }
        navigate(to, { replace: true });
      }}
      appearance={strandlyTheme}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signUpFallbackRedirectUrl="/onboarding/stylist/complete"
      signInFallbackRedirectUrl="/dashboard"
      navigate={(to) => {
        console.log('🧭 Clerk navigate:', to);
        // Handle Clerk's internal routes
        if (to.startsWith('/sign-in/factor-one')) {
          navigate('/sign-in', { replace: true });
          return;
        }
        navigate(to);
      }}
    >
      {children}
    </ClerkProvider>
  );
};
