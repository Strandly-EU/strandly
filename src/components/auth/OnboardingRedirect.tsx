import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useAuthStateLock } from '@/hooks/useAuthStateLock';

interface OnboardingRedirectProps {
  children: React.ReactNode;
  userType: 'stylist' | 'client';
  allowIncompleteOnboarding?: boolean; // If true, allow access even if onboarding is incomplete
}

export const OnboardingRedirect: React.FC<OnboardingRedirectProps> = ({ children, userType, allowIncompleteOnboarding = false }) => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);
  const { canPerformAction, recordAction, isAuthStateLocked } = useAuthStateLock();

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      if (!user?.id) {
        console.log('🔍 OnboardingRedirect: No user ID, skipping check');
        setIsChecking(false);
        return;
      }

      console.log(`🔍 OnboardingRedirect: Checking onboarding status for ${userType} user:`, user.id);

      // Check if auth state is locked
      if (isAuthStateLocked()) {
        console.warn('🔒 OnboardingRedirect: Auth state is locked, allowing access');
        setIsChecking(false);
        return;
      }

      // Check if we can perform this action
      if (!canPerformAction('checkOnboardingStatus')) {
        console.warn('🔒 OnboardingRedirect: Action blocked by auth state lock');
        setIsChecking(false);
        return;
      }

      recordAction('checkOnboardingStatus');

      try {
        if (userType === 'stylist') {
          // Check if stylist has completed onboarding
          try {
            const stylistProfiles = await simpleDirectusApi.readItems('stylist_profiles', {
              filter: { clerk_user_id: { _eq: user.id } }
            });

            if (stylistProfiles.length === 0) {
              // No stylist profile found, but this could be due to API permissions
              // Check if we have stylist onboarding data in localStorage as fallback
              const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
              if (stylistOnboardingData) {
                console.log('✅ Found stylist onboarding data in localStorage, allowing access');
                setIsChecking(false);
                return;
              }
              
              console.warn('⚠️ No stylist profile found - this could be due to API permissions');
              console.warn('⚠️ Allowing access to dashboard - user can complete onboarding later');
              setIsChecking(false);
              return;
            }

            const stylistProfile = stylistProfiles[0];
            
            // Check if required fields are completed
            const requiredFields = ['business_name', 'headline', 'bio', 'specialities'];
            const isOnboardingComplete = requiredFields.every(field => {
              const value = stylistProfile[field];
              return value && (Array.isArray(value) ? value.length > 0 : value.trim().length > 0);
            });

            if (!isOnboardingComplete && !allowIncompleteOnboarding) {
              navigate('/onboarding/stylist/personal', { replace: true });
              return;
            }
          } catch (apiError) {
            console.warn('⚠️ Could not check stylist onboarding status, allowing access to dashboard:', apiError);
            // If API is not available, allow access to dashboard
            // The user can complete onboarding later if needed
            setIsChecking(false);
            return;
          }
        } else if (userType === 'client') {
          // Check if client has completed onboarding
          try {
            const userProfiles = await simpleDirectusApi.readItems('user_profiles', {
              filter: { clerk_user_id: { _eq: user.id } }
            });

            if (userProfiles.length === 0) {
              // No user profile found, but this could be due to API permissions
              console.warn('⚠️ No user profile found - this could be due to API permissions');
              console.warn('⚠️ Allowing access to discovery - user can complete onboarding later');
              setIsChecking(false);
              return;
            }

            const userProfile = userProfiles[0];
            
            // Check if required fields are completed
            const requiredFields = ['first_name', 'last_name', 'phone_number'];
            const isOnboardingComplete = requiredFields.every(field => {
              const value = userProfile[field];
              return value && value.trim().length > 0;
            });

            if (!isOnboardingComplete && !allowIncompleteOnboarding) {
              navigate('/onboarding/client', { replace: true });
              return;
            }
          } catch (apiError) {
            console.warn('⚠️ Could not check client onboarding status, allowing access to discovery:', apiError);
            // If API is not available, allow access to discovery
            // The user can complete onboarding later if needed
            setIsChecking(false);
            return;
          }
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        // If there's an error, allow access to the main page
        // The user can complete onboarding later if needed
        setIsChecking(false);
        return;
      }

      setIsChecking(false);
    };

    checkOnboardingStatus();
  }, [user?.id, userType, navigate]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking your profile...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

