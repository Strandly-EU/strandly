import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';
import { useUser } from '@clerk/clerk-react';

interface StylistRouteProps {
  children: React.ReactNode;
}

export const StylistRoute: React.FC<StylistRouteProps> = ({ children }) => {
  const { user, isLoading } = useUnifiedAuth();
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    if (clerkLoaded && !isLoading) {
      timeoutId = setTimeout(() => {
        setIsInitializing(false);
      }, 1000); // Give a short delay for auth state to stabilize
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [clerkLoaded, isLoading]);

  // Show loading state while checking authentication
  if (isLoading || !clerkLoaded || isInitializing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Verifying access...</p>
        </div>
      </div>
    );
  }

  // If Clerk has a session but our auth doesn't, wait for sync
  if (clerkUser && !user) {
    console.log('⏳ StylistRoute: Waiting for auth sync...', { clerkUser, user });
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Syncing account...</p>
        </div>
      </div>
    );
  }

  // If not authenticated at all, redirect to sign-in
  if (!clerkUser && !user) {
    console.log('🚫 StylistRoute: No user, redirecting to sign-in');
    return <Navigate to="/sign-in" replace />;
  }

  // If user is not a stylist, check localStorage as fallback
  if (user && user.user_type !== 'stylist') {
    const localStorageUserType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
    const hasStylistData = localStorage.getItem('stylistDataSynced') || localStorage.getItem('stylistOnboardingData');
    
    console.log('🔍 StylistRoute: Checking user type:', { 
      userType: user.user_type, 
      localStorageType: localStorageUserType,
      hasStylistData 
    });
    
    if (localStorageUserType === 'stylist' || hasStylistData) {
      console.log('✅ StylistRoute: Found stylist data, allowing access');
      return <>{children}</>;
    } else {
      console.log('🚫 StylistRoute: Not a stylist, redirecting to home');
      return <Navigate to="/" replace />;
    }
  }

  // User is authenticated and is a stylist, render the protected content
  console.log('✅ StylistRoute: Access granted for stylist');
  return <>{children}</>;
};
