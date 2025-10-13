import { useState, useEffect, useRef } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { cleanupTurnstile } from '@/lib/turnstile-cleanup';

const SignupPage = () => {
  const [isMounted, setIsMounted] = useState(false);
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

  // Handle signup success - will be handled by Clerk's afterSignUpUrl
  useEffect(() => {
    // Set user type in localStorage when component mounts (as backup)
    localStorage.setItem('user_type', 'stylist');
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-4 sm:mb-6 text-foreground">Strandly Account Setup</h1>
        <div className="p-4 sm:p-6 bg-background">
          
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
              />
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default SignupPage;