import { logger } from '@/utils/logger';

import React, { createContext, useContext, ReactNode, useEffect, useState, useCallback, useRef } from 'react';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { canMakeUserProfileCall, resetUserProfileRateLimit } from '@/lib/rate-limiter';

interface ClientUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'client';
  directusId?: string;
}

interface ClientAuthContextType {
  user: ClientUser | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const ClientAuthContext = createContext<ClientAuthContextType | undefined>(undefined);

export const useClientAuth = () => {
  const context = useContext(ClientAuthContext);
  if (!context) {
    logger.error('useClientAuth must be used within a ClientAuthProvider');
    // Return fallback context instead of throwing
    return {
      user: null,
      isLoading: false,
      error: 'Context not available',
      refetch: async () => {}
    };
  }
  return context;
};

interface ClientAuthProviderProps {
  children: ReactNode;
}

export const ClientAuthProvider: React.FC<ClientAuthProviderProps> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const [user, setUser] = useState<ClientUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const hasInitialized = useRef(false);
  const lastClerkUserId = useRef<string | null>(null);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const fetchClientUser = useCallback(async () => {
    if (!clerkUser || !clerkLoaded) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    // Prevent concurrent calls
    if (isFetching) {
      return;
    }

    // Prevent duplicate calls for the same user
    if (lastClerkUserId.current === clerkUser.id && hasInitialized.current) {
      return;
    }

    // Rate limiting check
    if (!canMakeUserProfileCall(clerkUser.id)) {
      logger.warn('⚠️ Rate limit exceeded for client profile creation, skipping...');
      return;
    }

    try {
      setIsFetching(true);
      setIsLoading(true);
      setError(null);

      // Check if user profile already exists first
      let userProfile = await simpleDirectusApi.getUserProfileByClerkId(clerkUser.id);
      
      if (!userProfile) {
        // Create user profile if it doesn't exist
        userProfile = await simpleDirectusApi.createUserProfile({
          clerk_user_id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          first_name: clerkUser.firstName || '',
          last_name: clerkUser.lastName || '',
          phone_number: '',
          user_type: 'client',
          status: 'published',
          bio: '',
        });
      } else {
        logger.debug('✅ User profile already exists, using existing profile');
      }

      // Create or get client profile
      const clientProfile = await simpleDirectusApi.createOrGetClientProfile({
        id: clerkUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress || '',
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        user_type: 'client',
        status: 'published',
      });

      if (clientProfile) {
        setUser({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          firstName: clientProfile.first_name || clerkUser.firstName || '',
          lastName: clientProfile.last_name || clerkUser.lastName || '',
          userType: 'client',
          directusId: clientProfile.id,
        });

        // Mark as initialized and update last user ID
        hasInitialized.current = true;
        lastClerkUserId.current = clerkUser.id;
        
        // Reset rate limiter on successful profile creation
        resetUserProfileRateLimit(clerkUser.id);
      }
    } catch (err) {
      logger.error('❌ Client auth error:', err);
      setError('Failed to load client profile');
      setUser(null);
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  }, [clerkUser?.id, clerkLoaded, isFetching]); // Remove clerkUser from dependencies to prevent infinite loops

  useEffect(() => {
    // Clear any existing timeout
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    if (clerkLoaded && clerkUser) {
      // Debounce the fetch call by 500ms
      debounceTimeout.current = setTimeout(() => {
        fetchClientUser();
      }, 500);
    } else if (clerkLoaded && !clerkUser) {
      // User signed out
      setUser(null);
      setIsLoading(false);
      hasInitialized.current = false;
      lastClerkUserId.current = null;
    }

    // Cleanup timeout on unmount
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [clerkLoaded, clerkUser?.id, fetchClientUser]); // Only depend on clerkUser.id, not the entire object

  return (
    <ClientAuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        refetch: fetchClientUser,
      }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
};
