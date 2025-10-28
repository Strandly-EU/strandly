import { logger } from '@/utils/logger';

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';

export const useStylistRedirect = () => {
  const { user } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    const checkAndRedirect = async () => {
      if (!user) return;

      try {
        // Get user metadata to check user type
        const userType = user.publicMetadata?.userType as string;
        
        logger.debug('🔍 User type check:', { userType, currentPath: window.location.pathname });
        
        if (userType === 'stylist') {
          // Check if user is already on the dashboard or in onboarding
          const currentPath = window.location.pathname;
          const isOnDashboard = currentPath === '/dashboard';
          const isInOnboarding = currentPath.startsWith('/onboarding');
          const isInSignup = currentPath.startsWith('/sign-up');
          const isOnHome = currentPath === '/';
          
          logger.debug('🎯 Redirect check:', { isOnDashboard, isInOnboarding, isInSignup, isOnHome });
          
          // Redirect if on home page or other non-dashboard pages
          if (isOnHome || (!isOnDashboard && !isInOnboarding && !isInSignup)) {
            logger.debug('🚀 Redirecting to dashboard...');
            navigate('/dashboard', { replace: true });
          }
        }
      } catch (error) {
        logger.error('Error checking user type for redirect:', error);
      }
    };

    // Add a small delay to ensure user data is loaded
    const timer = setTimeout(checkAndRedirect, 100);
    return () => clearTimeout(timer);
  }, [user, navigate]);
};
