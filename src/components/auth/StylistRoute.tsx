import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';
import { useUser } from '@clerk/clerk-react';
import { UnifiedSyncService } from '@/lib/unified-sync-service';

interface StylistRouteProps {
  children: React.ReactNode;
}

export const StylistRoute: React.FC<StylistRouteProps> = ({ children }) => {
  const { user, isLoading, refetchUser } = useUnifiedAuth();
  const { user: clerkUser, isLoaded, isSignedIn } = useUser();
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const syncUser = async () => {
      // Only sync if we have a Clerk user but no unified user, and we're not already syncing
      if (clerkUser && !user && !isSyncing && !isLoading && isLoaded) {
        setIsSyncing(true);
        try {
          console.log('⏳ StylistRoute: Syncing user...', { clerkUser });
          const existingUser = await UnifiedSyncService.getUserByClerkId(clerkUser.id);
          
          if (!existingUser) {
            console.log('⚠️ StylistRoute: User not found, creating...');
            // Get user type with proper type validation
            const clerkUnsafeType = clerkUser.unsafeMetadata?.userType;
            const clerkPublicType = clerkUser.publicMetadata?.userType;
            const localStorageType = localStorage.getItem('user_type');
            
            let userType: 'client' | 'stylist' = 'stylist'; // Default to stylist for this route
            
            if (clerkUnsafeType === 'client' || clerkUnsafeType === 'stylist') {
              userType = clerkUnsafeType;
            } else if (clerkPublicType === 'client' || clerkPublicType === 'stylist') {
              userType = clerkPublicType;
            } else if (localStorageType === 'client' || localStorageType === 'stylist') {
              userType = localStorageType;
            }
            
            const { success, error } = await UnifiedSyncService.createUser(clerkUser, userType as 'client' | 'stylist');
            if (!success) {
              throw new Error(error);
            }
          }
          
          // Only refetch if we actually created a user or if the user type needs updating
          const currentUserType = existingUser?.user_type;
          const expectedUserType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
          
          if (!existingUser || (expectedUserType && currentUserType !== expectedUserType)) {
            console.log('🔄 StylistRoute: Refetching user after sync');
            await refetchUser();
          }
        } catch (error) {
          console.error('❌ StylistRoute: Sync failed:', error);
        } finally {
          setIsSyncing(false);
        }
      }
    };

    // Add a small delay to prevent race conditions with the main auth context
    const timeoutId = setTimeout(() => {
      syncUser();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [clerkUser, user, isSyncing, isLoading, refetchUser, isLoaded]);

  // Show loading state while Clerk is loading or we're syncing
  if (!isLoaded || isLoading || isSyncing) {
    console.log('🔄 StylistRoute: Still loading', {
      isLoaded,
      isLoading,
      isSyncing,
      user: !!user,
      clerkUser: !!clerkUser
    });
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">
            {isSyncing ? 'Syncing account...' : 'Verifying access...'}
          </p>
        </div>
      </div>
    );
  }

  // If not authenticated at all, redirect to sign-in
  if (!isSignedIn || (!clerkUser && !user)) {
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