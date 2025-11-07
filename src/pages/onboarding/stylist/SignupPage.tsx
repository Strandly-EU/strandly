import { logger } from '@/utils/logger';

import { useState, useEffect, useRef } from 'react';
import { SignUp, useAuth, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { cleanupTurnstile } from '@/lib/turnstile-cleanup';

const SignupPage = () => {
  const navigate = useNavigate();
  const { isSignedIn, isLoaded: authLoaded } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const [isMounted, setIsMounted] = useState(false);
  const [isSignupComplete, setIsSignupComplete] = useState(false);
  const signupContainerRef = useRef<HTMLDivElement>(null);
  const turnstileCleanupInterval = useRef<NodeJS.Timeout | null>(null);

  // NEW: Onboarding name to prefill Clerk
  const [onboardingName, setOnboardingName] = useState<{first_name?: string; last_name?: string}>({});
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      setOnboardingName({
        first_name: saved.first_name || '',
        last_name: saved.last_name || '',
      });
    } catch {
      setOnboardingName({});
    }
  }, []);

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

  // Check if user is already signed in and redirect them
  useEffect(() => {
    if (authLoaded && userLoaded) {
      if (isSignedIn && user) {
        logger.debug('✅ User is already signed in, redirecting...', {
          userId: user.id,
          userType: user.unsafeMetadata?.userType || user.publicMetadata?.userType
        });
        
        // Determine redirect based on user type
        const userType = user.unsafeMetadata?.userType || user.publicMetadata?.userType;
        const redirectUrl = userType === 'stylist' 
          ? '/stylist/dashboard' 
          : '/discovery';
        
        logger.debug('🧭 Redirecting signed-in user to:', redirectUrl);
        navigate(redirectUrl, { replace: true });
      }
    }
  }, [authLoaded, userLoaded, isSignedIn, user, navigate]);

  // Handle signup success - will be handled by Clerk's forceRedirectUrl
  useEffect(() => {
    // Set user type in localStorage when component mounts (as backup)
    localStorage.setItem('user_type', 'stylist');
    
    // Set up a listener for signup completion
    const handleSignupComplete = () => {
      setIsSignupComplete(true);
      logger.debug('✅ Signup completed successfully');
    };

    // Listen for Clerk signup completion events
    window.addEventListener('clerk:signup:complete', handleSignupComplete);
    
    // Also listen for navigation changes that might indicate signup completion
    const handleNavigation = () => {
      const currentPath = window.location.pathname;
      if (currentPath.includes('/stylist/dashboard')) {
        setIsSignupComplete(true);
        logger.debug('✅ Signup completed - redirected to dashboard');
      }
    };

    // Listen for popstate events (back/forward navigation)
    window.addEventListener('popstate', handleNavigation);
    
    return () => {
      window.removeEventListener('clerk:signup:complete', handleSignupComplete);
      window.removeEventListener('popstate', handleNavigation);
    };
  }, []);

  // Show loading state while checking auth status
  if (!authLoaded || !userLoaded) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="mt-4 text-foreground">Loading...</p>
      </div>
    );
  }

  // If user is already signed in, show redirecting message (they'll be redirected)
  if (isSignedIn && user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
        <div className="text-center p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-foreground">You're already signed in. Redirecting...</p>
        </div>
      </div>
    );
  }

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
                forceRedirectUrl="/stylist/dashboard"
                appearance={{
                  variables: {
                    colorPrimary: '#6B3F1D',
                    colorBackground: '#e7cfb1',
                    colorText: '#1a0f0a',
                  }
                }}
                unsafeMetadata={{ userType: 'stylist' }}
                // Prefill names from onboarding
                initialValues={{
                  firstName: onboardingName.first_name || undefined,
                  lastName: onboardingName.last_name || undefined,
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