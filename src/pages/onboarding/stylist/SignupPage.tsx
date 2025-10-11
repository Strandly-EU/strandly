import { useState } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { useToastSimple } from '@/hooks/use-toast-simple';

const SignupPage = () => {
  const { showError: _showError, showSuccess: _showSuccess } = useToastSimple();
  const [signupError, _setSignupError] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-4 sm:mb-6 text-foreground">Strandly Account Setup</h1>
            <div className="p-4 sm:p-6 bg-background">
          
          {signupError && (
            <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-md text-sm">
              {signupError}
            </div>
          )}
          
          <div className="clerk-signup-wrapper">
            <SignUp 
              fallbackRedirectUrl="/stylist/dashboard"
              appearance={{
                variables: {
                  colorPrimary: '#6B3F1D',
                  colorBackground: '#e7cfb1',
                  colorText: '#1a0f0a',
                }
              }}
              unsafeMetadata={{
                userType: 'stylist'
              }}
            />
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default SignupPage;