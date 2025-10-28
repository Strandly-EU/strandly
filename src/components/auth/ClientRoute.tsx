import { logger } from '@/utils/logger';

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useClientAuth } from '@/contexts/ClientAuthContext';

interface ClientRouteProps {
  children: React.ReactNode;
}

export const ClientRoute: React.FC<ClientRouteProps> = ({ children }) => {
  try {
    const { user, isLoading } = useClientAuth();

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
  } catch (error) {
    logger.error('ClientRoute error:', error);
    return <Navigate to="/sign-in" replace />;
  }
};
