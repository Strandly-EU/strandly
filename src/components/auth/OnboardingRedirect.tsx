import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

interface OnboardingRedirectProps {
  children: React.ReactNode;
  userType: 'stylist' | 'client';
}

export const OnboardingRedirect: React.FC<OnboardingRedirectProps> = ({ children, userType }) => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      if (!user?.id) {
        setIsChecking(false);
        return;
      }

      try {
        if (userType === 'stylist') {
          // Check if stylist has completed onboarding
          const stylistProfiles = await simpleDirectusApi.readItems('stylist_profiles', {
            filter: { clerk_user_id: { _eq: user.id } }
          });

          if (stylistProfiles.length === 0) {
            // No stylist profile found, redirect to onboarding
            console.log('🔍 No stylist profile found, redirecting to onboarding');
            navigate('/onboarding/stylist/personal', { replace: true });
            return;
          }

          const stylistProfile = stylistProfiles[0];
          
          // Check if required fields are completed
          const requiredFields = ['business_name', 'headline', 'bio', 'specialities'];
          const isOnboardingComplete = requiredFields.every(field => {
            const value = stylistProfile[field];
            return value && (Array.isArray(value) ? value.length > 0 : value.trim().length > 0);
          });

          if (!isOnboardingComplete) {
            console.log('🔍 Stylist onboarding incomplete, redirecting to onboarding');
            navigate('/onboarding/stylist/personal', { replace: true });
            return;
          }
        } else if (userType === 'client') {
          // Check if client has completed onboarding
          const userProfiles = await simpleDirectusApi.readItems('user_profiles', {
            filter: { clerk_user_id: { _eq: user.id } }
          });

          if (userProfiles.length === 0) {
            // No user profile found, redirect to onboarding
            console.log('🔍 No client profile found, redirecting to onboarding');
            navigate('/onboarding/client', { replace: true });
            return;
          }

          const userProfile = userProfiles[0];
          
          // Check if required fields are completed
          const requiredFields = ['first_name', 'last_name', 'phone_number'];
          const isOnboardingComplete = requiredFields.every(field => {
            const value = userProfile[field];
            return value && value.trim().length > 0;
          });

          if (!isOnboardingComplete) {
            console.log('🔍 Client onboarding incomplete, redirecting to onboarding');
            navigate('/onboarding/client', { replace: true });
            return;
          }
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        // If there's an error, assume onboarding is complete to avoid infinite redirects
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
