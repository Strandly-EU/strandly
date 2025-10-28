import { logger } from '@/utils/logger';

import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useNavigationLock } from '@/hooks/useNavigationLock';

interface StylistRedirectWrapperProps {
  children: React.ReactNode;
}

export const StylistRedirectWrapper: React.FC<StylistRedirectWrapperProps> = ({ children }) => {
  const { user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const { canNavigate, recordNavigation } = useNavigationLock();

  useEffect(() => {
    const checkAndRedirect = () => {
      if (!user) return;

      try {
        const userType = user.publicMetadata?.userType as string;
        
        if (userType === 'stylist') {
          const currentPath = location.pathname;
          const isOnDashboard = currentPath === '/dashboard';
          
          // Only redirect if not already on the dashboard
          if (!isOnDashboard) {
            const targetPath = '/dashboard';
            if (canNavigate(targetPath)) {
              logger.debug('🎯 Redirecting stylist to dashboard');
              recordNavigation(targetPath);
              navigate(targetPath, { replace: true });
            } else {
              logger.warn('🔒 StylistRedirectWrapper: Navigation blocked by lock');
            }
          }
        }
      } catch (error) {
        logger.error('Error in StylistRedirectWrapper:', error);
      }
    };

    // Check immediately and after a short delay
    checkAndRedirect();
    const timer = setTimeout(checkAndRedirect, 1000);
    
    return () => clearTimeout(timer);
  }, [user, navigate, location.pathname]);

  return <>{children}</>;
};
