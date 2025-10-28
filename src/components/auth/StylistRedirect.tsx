import { logger } from '@/utils/logger';

import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';

interface StylistRedirectProps {
  children: React.ReactNode;
}

export const StylistRedirect: React.FC<StylistRedirectProps> = ({ children }) => {
  const { user } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    const checkUserType = async () => {
      if (!user) return;

      try {
        // Get user metadata to check user type
        const userType = user.publicMetadata?.userType as string;
        
        if (userType === 'stylist') {
          // Check if user is already on the dashboard
          if (window.location.pathname !== '/dashboard') {
            navigate('/dashboard', { replace: true });
          }
        }
      } catch (error) {
        logger.error('Error checking user type:', error);
      }
    };

    checkUserType();
  }, [user, navigate]);

  return <>{children}</>;
};

