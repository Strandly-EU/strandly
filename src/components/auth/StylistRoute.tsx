import React from 'react';
import { Navigate } from 'react-router-dom';
import { useStylistAuth } from '@/contexts/StylistAuthContext';
import { useUser } from '@clerk/clerk-react';
import { logger } from '@/utils/logger';

interface StylistRouteProps {
  children: React.ReactNode;
}

export const StylistRoute: React.FC<StylistRouteProps> = ({ children }) => {
  const { user: clerkUser } = useUser();
  
  // Add a try-catch to handle context errors gracefully
  let user, isLoading;
  try {
    const authContext = useStylistAuth();
    user = authContext.user;
    isLoading = authContext.isLoading;
  } catch (error) {
    logger.error('StylistRoute: Context error:', error);
    return <Navigate to="/sign-in" replace />;
  }

  // Check if user type is set to client instead of stylist
  const userType = clerkUser?.unsafeMetadata?.userType || clerkUser?.publicMetadata?.userType;
  if (userType === 'client') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
          <p className="text-muted-foreground">This area is for stylists only.</p>
          <Navigate to="/client-dashboard" replace />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/sign-in" replace />;
  }

  return <>{children}</>;
};
