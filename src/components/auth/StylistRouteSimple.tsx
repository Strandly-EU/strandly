import { logger } from '@/utils/logger';

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useStylistAuth } from '@/contexts/StylistAuthContext';

interface StylistRouteProps {
  children: React.ReactNode;
}

export const StylistRouteSimple: React.FC<StylistRouteProps> = ({ children }) => {
  // Add a try-catch to handle context errors gracefully
  let user, isLoading;
  try {
    const authContext = useStylistAuth();
    user = authContext.user;
    isLoading = authContext.isLoading;
  } catch (error) {
    logger.error('StylistRouteSimple: Context error:', error);
    return <Navigate to="/sign-in" replace />;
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
