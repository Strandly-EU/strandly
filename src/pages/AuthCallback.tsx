import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';
import { hybridAuth } from '@/lib/auth-hybrid';
import { FullScreenLoader } from '@/components/ui/FullScreenLoader';
import { GoogleSignupFlow } from '@/components/auth/GoogleSignupFlow';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { signInWithGoogleIdToken, createGoogleUser } = useUnifiedAuth();
  const [isNewUser, setIsNewUser] = useState(false);
  const [userInfo, setUserInfo] = useState<{
    email: string;
    firstName: string;
    lastName: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        
        // Get the session from the URL hash
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {

          navigate('/login?error=auth_callback_failed');
          return;
        }

        if (data.session && data.session.user) {
          
          // Check if this is a new user by checking if they exist in our system
          try {
            
            const { user: existingUser, error: getUserError } = await hybridAuth.getCurrentUser();
            
            if (existingUser && !getUserError) {
              // Existing user - redirect to home
              
              navigate('/');
              return;
            }
          } catch (getUserError) {
            
          }
          
          // This is a new user - show signup flow
          const user = data.session.user;
          const fullName = user.user_metadata?.full_name || user.user_metadata?.name || '';
          const nameParts = fullName.split(' ');
          const firstName = nameParts[0] || '';
          const lastName = nameParts.slice(1).join(' ') || '';
          
          
          setUserInfo({
            email: user.email || '',
            firstName,
            lastName
          });
          setIsNewUser(true);
          setIsLoading(false);
        } else {
          // No session, redirect to login
          
          navigate('/login');
        }
      } catch (error) {
        console.error('❌ Auth callback error:', error);
        navigate('/login?error=auth_callback_failed');
      }
    };

    // Add timeout to prevent hanging
    const timeout = setTimeout(() => {
      
      navigate('/login?error=callback_timeout');
    }, 10000); // 10 second timeout

    handleAuthCallback().finally(() => {
      clearTimeout(timeout);
    });
  }, [navigate]);

  const handleSignupComplete = async (userType: 'stylist' | 'client') => {
    if (!userInfo) {
      console.error('❌ No user info available for signup');
      navigate('/login?error=no_user_info');
      return;
    }
    
    try {
      
      // Create user profile in Directus
      await createGoogleUser({
        email: userInfo.email,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        userType
      });
      
      
      navigate('/');
    } catch (error) {
      console.error('❌ Error creating Google user profile:', error);
      navigate('/login?error=signup_failed');
    }
  };

  const handleSignupCancel = () => {
    

    navigate('/login');
  };

  if (isLoading) {
    return (
      <FullScreenLoader 
        message="Completing sign-in..." 
        showProgress={false}
      />
    );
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

  return (
    <FullScreenLoader 
      message="Redirecting..." 
      showProgress={false}
    />
  );
};

export default AuthCallback;