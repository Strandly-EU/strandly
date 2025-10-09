import { ClerkProvider } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Appearance } from '@clerk/types';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error('Missing Clerk publishable key.');
}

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

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      routerPush={(to: string) => navigate(to)}
      routerReplace={(to: string) => navigate(to, { replace: true })}
      appearance={strandlyTheme}
      redirectUrl="/onboarding/stylist/complete"
      afterSignUpUrl="/onboarding/stylist/complete"                                                                                                                     
      afterSignInUrl="/"  
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signUpForceRedirectUrl="/onboarding/stylist/complete"
      signInFallbackRedirectUrl="/"
    >
      {children}
    </ClerkProvider>
  );
};
