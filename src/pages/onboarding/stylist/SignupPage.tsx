import { logger } from '@/utils/logger';

import { useState, useEffect, useRef } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { cleanupTurnstile } from '@/lib/turnstile-cleanup';

const SignupPage = () => {
  const [isMounted, setIsMounted] = useState(false);
  const [isSignupComplete, setIsSignupComplete] = useState(false);
  const signupContainerRef = useRef<HTMLDivElement>(null);
  const turnstileCleanupInterval = useRef<NodeJS.Timeout | null>(null);

  // NEW: Onboarding data to prefill Clerk
  const [onboardingName, setOnboardingName] = useState<any>({});
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      setOnboardingName(saved);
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
                path="/onboarding/stylist/signup"
                routing="path"
                forceRedirectUrl="/stylist/dashboard"
                appearance={{
                  variables: {
                    colorPrimary: '#6B3F1D',
                    colorBackground: '#e7cfb1',
                    colorText: '#1a0f0a',
                  }
                }}
                unsafeMetadata={{
                  userType: 'stylist',
                  // Pass all onboarding data to metadata for webhook to pick up
                  bio: onboardingName.bio,
                  experience: onboardingName.experience,
                  location: onboardingName.location,
                  headline: onboardingName.headline,
                  business_name: onboardingName.business_name,
                  business_license: onboardingName.business_license,
                  account_type: onboardingName.account_type,
                  social_instagram: onboardingName.social_instagram,
                  social_website: onboardingName.social_website,
                  social_tiktok: onboardingName.social_tiktok,
                  specialties: onboardingName.specialties,
                  location_details: onboardingName.location_details
                }}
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
