import { logger } from '@/utils/logger';

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { FullScreenLoader } from '@/components/ui/FullScreenLoader';
import { GoogleSignupFlow, LocationData } from '@/components/auth/GoogleSignupFlow';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { hybridAuth } from '@/lib/auth-hybrid';

const AuthCallback = () => {
  const navigate = useNavigate();
  const [isNewUser, setIsNewUser] = useState(false);
  const [userInfo, setUserInfo] = useState<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          navigate('/login?error=auth_callback_failed');
          return;
        }

        if (data.session && data.session.user) {
          const { user } = data.session;
          
          // Check if user exists in our DB
          try {
            const { user: existingUser, error: getUserError } = await hybridAuth.getCurrentUser();
            if (existingUser && !getUserError) {
              navigate('/');
              return;
            }
          } catch (e) { /* Expected error for new user */ }

          // New user flow
          const fullName = user.user_metadata?.full_name || user.user_metadata?.name || '';
          const nameParts = fullName.split(' ');
          const firstName = nameParts[0] || '';
          const lastName = nameParts.slice(1).join(' ') || '';

          setUserInfo({
            id: user.id,
            email: user.email || '',
            firstName,
            lastName,
          });
          setIsNewUser(true);
          setIsLoading(false);
        } else {
          navigate('/login');
        }
      } catch (error) {
        logger.error('❌ Auth callback error:', error);
        navigate('/login?error=auth_callback_failed');
      }
    };

    const timeout = setTimeout(() => navigate('/login?error=callback_timeout'), 10000);
    handleAuthCallback().finally(() => clearTimeout(timeout));

  }, [navigate]);

  const handleSignupComplete = async (userType: 'stylist' | 'client', location?: LocationData) => {
    if (!userInfo) {
      logger.error('❌ No user info available for signup');
      navigate('/login?error=no_user_info');
      return;
    }

    try {
      // Step 1: Create the user profile in Directus
      const userProfile = await simpleDirectusApi.createUserProfile({
        clerk_user_id: userInfo.id,
        email: userInfo.email,
        first_name: userInfo.firstName,
        last_name: userInfo.lastName,
        user_type: userType,
        status: 'active',
        phone_number: '',
      });

      if (!userProfile) {
        throw new Error('Failed to create user profile in Directus.');
      }

      // Step 2: If stylist, update their location
      if (userType === 'stylist' && location) {
        await simpleDirectusApi.updateStylistLocation(userInfo.id, location);
      }

      // Navigate to home on success
      navigate('/');

    } catch (error) {
      logger.error('❌ Error during final signup steps:', error);
      navigate('/login?error=signup_failed');
    }
  };

  const handleSignupCancel = () => {
    navigate('/login');
  };

  if (isLoading) {
    return <FullScreenLoader message="Completing sign-in..." />;
  }

  if (isNewUser && userInfo) {
    return (
      <GoogleSignupFlow
        userEmail={userInfo.email}
        userFirstName={userInfo.firstName}
        userLastName={userInfo.lastName}
        onComplete={handleSignupComplete}
        onCancel={handleSignupCancel}
      />
    );
  }

  return <FullScreenLoader message="Redirecting..." />;
};

export default AuthCallback;