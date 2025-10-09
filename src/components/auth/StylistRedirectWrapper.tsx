import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';

interface StylistRedirectWrapperProps {
  children: React.ReactNode;
}

export const StylistRedirectWrapper: React.FC<StylistRedirectWrapperProps> = ({ children }) => {
  const { user } = useUser();
  const navigate = useNavigate();
  const location = useLocation();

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
            console.log('🎯 Redirecting stylist to dashboard');
            navigate('/dashboard', { replace: true });
          }
        }
      } catch (error) {
        console.error('Error in StylistRedirectWrapper:', error);
      }
    };

    // Check immediately and after a short delay
    checkAndRedirect();
    const timer = setTimeout(checkAndRedirect, 1000);
    
    return () => clearTimeout(timer);
  }, [user, navigate, location.pathname]);

  return <>{children}</>;
};
