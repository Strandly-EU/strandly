import { useState, useEffect, useRef } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { cleanupTurnstile } from '@/lib/turnstile-cleanup';

const SignupPage = () => {
  const [isMounted, setIsMounted] = useState(false);
  const [isSignupComplete, setIsSignupComplete] = useState(false);
  const signupContainerRef = useRef<HTMLDivElement>(null);
  const turnstileCleanupInterval = useRef<NodeJS.Timeout | null>(null);

  // Prevent multiple Turnstile rendering
  useEffect(() => {
    setIsMounted(true);
    
    // Clean up any existing Turnstile widgets on mount
    cleanupTurnstile();

    // Set up continuous cleanup to prevent multiple Turnstile instances
    turnstileCleanupInterval.current = setInterval(() => {
      cleanupTurnstile();
    }, 1000);

    // Clean up on unmount
    return () => {
      cleanupTurnstile();
      if (turnstileCleanupInterval.current) {
        clearInterval(turnstileCleanupInterval.current);
      }
    };
  }, []);

  // Prevent multiple SignUp component renders
  useEffect(() => {
    if (signupContainerRef.current && !isSignupComplete) {
      // Clear any existing content
      signupContainerRef.current.innerHTML = '';
    }
  }, [isSignupComplete]);

  // Handle signup success - will be handled by Clerk's afterSignUpUrl
  useEffect(() => {
    // Set user type in localStorage when component mounts (as backup)
    localStorage.setItem('user_type', 'stylist');
    
    // Set up a listener for signup completion
    const handleSignupComplete = () => {
      setIsSignupComplete(true);
      console.log('✅ Signup completed successfully');
    };

    // Listen for Clerk signup completion events
    window.addEventListener('clerk:signup:complete', handleSignupComplete);
    
    return () => {
      window.removeEventListener('clerk:signup:complete', handleSignupComplete);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-4 sm:mb-6 text-foreground">Strandly Account Setup</h1>
        <div className="p-4 sm:p-6 bg-background">
          
          <div 
            ref={signupContainerRef}
            className="clerk-signup-wrapper"
            key={`signup-container-${isMounted ? 'mounted' : 'unmounted'}`}
          >
            {isMounted && !isSignupComplete && (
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
                onSignUpSuccess={() => {
                  console.log('✅ Clerk signup successful');
                  setIsSignupComplete(true);
                  // Ensure user type is set
                  localStorage.setItem('user_type', 'stylist');
                }}
                onSignUpError={(error) => {
                  console.error('❌ Clerk signup error:', error);
                }}
              />
            )}
            {isSignupComplete && (
              <div className="text-center p-6">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-foreground">Completing your signup...</p>
              </div>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default SignupPage;