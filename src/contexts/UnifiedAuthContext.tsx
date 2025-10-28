import { logger } from '@/utils/logger';

import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

interface UnifiedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'stylist' | 'client';
  directusId?: string;
  phone?: string;
  avatar?: string;
  bio?: string;
  isVerified?: boolean;
  status?: string;
}

interface UnifiedAuthContextType {
  user: UnifiedUser | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
}

export const UnifiedAuthContext = createContext<UnifiedAuthContextType | undefined>(undefined);

export const useUnifiedAuth = () => {
  const context = useContext(UnifiedAuthContext);
  if (!context) {
    throw new Error('useUnifiedAuth must be used within a UnifiedAuthProvider');
  }
  return context;
};

interface UnifiedAuthProviderProps {
  children: ReactNode;
}

export const UnifiedAuthProvider: React.FC<UnifiedAuthProviderProps> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const [user, setUser] = useState<UnifiedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUnifiedUser = async () => {
    if (!clerkUser) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Try to get user profile from Directus
      const profiles = await simpleDirectusApi.readItems('user_profiles', {
        filter: { clerk_user_id: { _eq: clerkUser.id } }
      });

      if (profiles && profiles.length > 0) {
        const profile = profiles[0];
        setUser({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          firstName: clerkUser.firstName || '',
          lastName: clerkUser.lastName || '',
          userType: profile.user_type || 'client',
          directusId: profile.id,
          phone: profile.phone_number,
          // avatar: profile.avatar, // Don't set avatar field - it expects a UUID file reference, not a URL
          bio: profile.bio,
          isVerified: profile.is_verified || false,
          status: profile.status || 'active'
        });
      } else {
        // Create a basic user profile if none exists
        try {
          const newProfile = await simpleDirectusApi.createUserProfile({
            clerk_user_id: clerkUser.id,
            email: clerkUser.primaryEmailAddress?.emailAddress || '',
            first_name: clerkUser.firstName || '',
            last_name: clerkUser.lastName || '',
            phone_number: '',
            user_type: 'client', // Default to client
            status: 'active'
          });

          setUser({
            id: clerkUser.id,
            email: clerkUser.primaryEmailAddress?.emailAddress || '',
            firstName: clerkUser.firstName || '',
            lastName: clerkUser.lastName || '',
            userType: 'client',
            directusId: newProfile.id,
            phone: '',
            isVerified: false,
            status: 'active'
          });
        } catch (profileError: any) {
          // Check if it's a 403 permission error
          if (profileError?.response?.status === 403) {
            logger.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
            logger.warn('⚠️ This is likely a backend configuration issue');
            logger.warn('⚠️ User can still proceed with authentication');
          } else {
            logger.warn('⚠️ Could not create user profile in Directus:', profileError);
          }
          
          // Set user data even if profile creation failed
          setUser({
            id: clerkUser.id,
            email: clerkUser.primaryEmailAddress?.emailAddress || '',
            firstName: clerkUser.firstName || '',
            lastName: clerkUser.lastName || '',
            userType: 'client',
            directusId: undefined,
            phone: '',
            isVerified: false,
            status: 'active'
          });
        }
      }
    } catch (err) {
      logger.error('Error fetching unified user:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch user');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (clerkLoaded) {
      fetchUnifiedUser();
    }
  }, [clerkUser, clerkLoaded]);

  const hasPermission = (_permission: string): boolean => {
    if (!user) return false;
    // Add permission logic based on user type and status
    return user.isVerified || false;
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
    return user.userType === role;
  };

  const value: UnifiedAuthContextType = {
    user,
    isLoading,
    error,
    refetch: fetchUnifiedUser,
    hasPermission,
    hasRole
  };

  return (
    <UnifiedAuthContext.Provider value={value}>
      {children}
    </UnifiedAuthContext.Provider>
  );
};
