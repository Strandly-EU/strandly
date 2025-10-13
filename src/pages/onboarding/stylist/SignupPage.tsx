import { useState, useEffect, useRef } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { cleanupTurnstile } from '@/lib/turnstile-cleanup';

const SignupPage = () => {
  const { showError, showSuccess } = useToastSimple();
  const [signupError, setSignupError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const signupContainerRef = useRef<HTMLDivElement>(null);

  // Prevent multiple Turnstile rendering
  useEffect(() => {
    setIsMounted(true);
    
    // Clean up any existing Turnstile widgets on mount
    cleanupTurnstile();

    // Clean up on unmount
    return () => {
      cleanupTurnstile();
    };
  }, []);

  // Prevent multiple SignUp component renders
  useEffect(() => {
    if (signupContainerRef.current) {
      // Clear any existing content
      signupContainerRef.current.innerHTML = '';
    }
  }, []);

  // Handle signup success
  const handleSignupSuccess = () => {
    console.log('✅ Signup successful, redirecting to dashboard...');
    setIsSigningUp(false);
    showSuccess('Account created successfully! Redirecting to dashboard...');
    
    // Set user type in localStorage as backup
    localStorage.setItem('user_type', 'stylist');
    
    // Redirect to dashboard after a short delay
    setTimeout(() => {
      window.location.href = '/stylist/dashboard';
    }, 1000);
  };

  // Handle signup error
  const handleSignupError = (error: any) => {
    console.error('❌ Signup error:', error);
    setIsSigningUp(false);
    setSignupError(error.message || 'An error occurred during signup');
    showError('Signup failed. Please try again.');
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

          {isSigningUp && (
            <div className="mb-4 p-3 bg-blue-100 border border-blue-300 text-blue-700 rounded-md text-sm text-center">
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-700 mr-2"></div>
                Creating your account...
              </div>
            </div>
          )}
          
          <div 
            ref={signupContainerRef}
            className="clerk-signup-wrapper"
            key="signup-container"
          >
            {isMounted && (
              <SignUp 
                fallbackRedirectUrl="/stylist/dashboard"
                afterSignUpUrl="/stylist/dashboard"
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
                onSuccess={handleSignupSuccess}
                onError={handleSignupError}
              />
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default SignupPage;