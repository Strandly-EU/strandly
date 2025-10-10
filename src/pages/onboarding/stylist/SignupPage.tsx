
import { useEffect, useState } from 'react';
import { SignUp, useClerk } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { useToastSimple } from '@/hooks/use-toast-simple';

const SignupPage = () => {
  const navigate = useNavigate();
  const { showError, showSuccess } = useToastSimple();
  const [onboardingData, setOnboardingData] = useState({});
  const [signupError, setSignupError] = useState<string | null>(null);

  useEffect(() => {
    console.log('🔍 SignupPage loaded');
    console.log('🔑 Environment check:', {
      VITE_CLERK_PUBLISHABLE_KEY: import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ? 'Set' : 'Missing',
      NODE_ENV: import.meta.env.NODE_ENV,
      MODE: import.meta.env.MODE
    });
    // Don't pass any metadata to Clerk for now to isolate the 422 error
    setOnboardingData({});
  }, []);

  const handleSignUpError = (error: any) => {
    console.error('❌ Signup error:', error);
    console.error('❌ Error details:', JSON.stringify(error, null, 2));
    
    let errorMessage = 'Failed to create account. Please check your information and try again.';
    
    if (error?.errors && error.errors.length > 0) {
      const firstError = error.errors[0];
      if (firstError.message) {
        errorMessage = firstError.message;
      } else if (firstError.longMessage) {
        errorMessage = firstError.longMessage;
      }
    }
    
    setSignupError(errorMessage);
    showError(errorMessage);
  };

  const handleSignUpSuccess = () => {
    setSignupError(null);
    showSuccess('Account created successfully! Redirecting...');
  };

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
              appearance={{
                variables: {
                  colorPrimary: '#6B3F1D',
                  colorBackground: '#e7cfb1',
                  colorText: '#1a0f0a',
                }
              }}
            />
          </div>
          
          {/* Fallback message if Clerk fails */}
          <div className="mt-3 p-3 bg-yellow-100 border border-yellow-300 rounded-md text-sm text-yellow-800">
            <p><strong>Note:</strong> If you're experiencing signup issues, please try:</p>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>Check your internet connection</li>
              <li>Try using a different email address</li>
              <li>Ensure your password meets the requirements</li>
              <li>Contact support if the issue persists</li>
            </ul>
          </div>
          
          {/* Debug info */}
          <div className="mt-3 p-2 bg-gray-100 rounded-md text-xs text-gray-600">
            <p><strong>Debug Info:</strong></p>
            <p>Metadata: {JSON.stringify(onboardingData, null, 2)}</p>
          </div>
          <div className="mt-3 text-center">
            <button 
              type="button" 
              onClick={() => navigate('/onboarding/stylist/images')} 
              className="px-6 py-3 bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white rounded-lg transition-colors"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
