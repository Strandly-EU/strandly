import { logger } from '@/utils/logger';

import React, { createContext, useContext, ReactNode, useEffect, useState, useCallback, useRef } from 'react';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { canMakeUserProfileCall, canMakeStylistDataCall } from '@/lib/rate-limiter';
import { useNavigationLock } from '@/hooks/useNavigationLock';
import { retryStylistDataCall } from '@/lib/api-retry';

interface StylistUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'stylist';
  stylist: any;
  profile: any;
}

interface StylistAuthContextType {
  user: StylistUser | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const StylistAuthContext = createContext<StylistAuthContextType | undefined>(undefined);

export const useStylistAuth = () => {
  const context = useContext(StylistAuthContext);
  if (!context) {
    logger.error('useStylistAuth must be used within a StylistAuthProvider');
    // Return a fallback context to prevent crashes
    return {
      user: null,
      isLoading: false,
      error: 'Context not available',
      refetch: async () => {}
    };
  }
  return context;
};

interface StylistAuthProviderProps {
  children: ReactNode;
}

export const StylistAuthProvider: React.FC<StylistAuthProviderProps> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const [user, setUser] = useState<StylistUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const hasInitialized = useRef(false);
  const lastClerkUserId = useRef<string | null>(null);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const retryCount = useRef(0);
  const maxRetries = 3;
  const circuitBreaker = useRef(false);
  const { lockNavigation } = useNavigationLock();

  const fetchStylistUser = useCallback(async () => {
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

    // Check circuit breaker
    if (circuitBreaker.current) {
      logger.warn('⚠️ Circuit breaker is open, stopping attempts');
      return;
    }

    // Check retry limit
    if (retryCount.current >= maxRetries) {
      logger.warn('⚠️ Maximum retry limit reached, opening circuit breaker');
      circuitBreaker.current = true;
      lockNavigation(); // Lock navigation to prevent loops
      return;
    }

    // Rate limiting check
    if (!canMakeUserProfileCall(clerkUser.id)) {
      logger.warn('⚠️ Rate limit exceeded for user profile creation, skipping...');
      return;
    }

    try {
      setIsFetching(true);
      setIsLoading(true);
      setError(null);

      // First, check if user has stylist indicators in localStorage
      const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
      const userType = localStorage.getItem('user_type');
      
      if (stylistOnboardingData || userType === 'stylist') {
        logger.debug('✅ StylistAuthContext: Found stylist indicators, creating user without API call');
        
        // Create user object without API calls to avoid 403 errors
        setUser({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          firstName: clerkUser.firstName || '',
          lastName: clerkUser.lastName || '',
          userType: 'stylist',
          stylist: null,
          profile: null,
        });

        hasInitialized.current = true;
        lastClerkUserId.current = clerkUser.id;
        retryCount.current = 0; // Reset retry count on success
        return;
      }

      // Try to create or get user profile using robust API
      try {
        const { user: userProfile, error: profileError } = await robustDirectusApi.createUserFromClerk(clerkUser);
        
        if (profileError) {
          logger.warn('⚠️ Profile creation failed:', profileError);
          throw new Error(profileError);
        }

        if (userProfile) {
          // Get stylist profile with rate limiting
          if (!canMakeStylistDataCall(clerkUser.id)) {
            logger.warn('⚠️ Rate limit exceeded for stylist data fetch, using fallback...');
            // Set user with basic data if rate limited
            setUser({
              id: clerkUser.id,
              email: clerkUser.primaryEmailAddress?.emailAddress || '',
              firstName: clerkUser.firstName || '',
              lastName: clerkUser.lastName || '',
              userType: 'stylist',
              stylist: null,
              profile: null,
            });
            hasInitialized.current = true;
            lastClerkUserId.current = clerkUser.id;
            return;
          }

          const stylists = await retryStylistDataCall(() => simpleDirectusApi.getStylists());
          const stylistData = stylists.find(s => s.stylist.clerk_user_id === clerkUser.id);

          setUser({
            id: clerkUser.id,
            email: clerkUser.primaryEmailAddress?.emailAddress || '',
            firstName: clerkUser.firstName || '',
            lastName: clerkUser.lastName || '',
            userType: 'stylist',
            stylist: stylistData?.stylist || null,
            profile: stylistData?.profile || null,
          });

          // Mark as initialized and update last user ID
          hasInitialized.current = true;
          lastClerkUserId.current = clerkUser.id;
          retryCount.current = 0; // Reset retry count on success
        }
      } catch (apiError) {
        logger.warn('⚠️ API call failed, but user has stylist indicators, proceeding anyway:', apiError);
        
        // Even if API fails, create user if we have stylist indicators
        setUser({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          firstName: clerkUser.firstName || '',
          lastName: clerkUser.lastName || '',
          userType: 'stylist',
          stylist: null,
          profile: null,
        });

        hasInitialized.current = true;
        lastClerkUserId.current = clerkUser.id;
        retryCount.current = 0; // Reset retry count on success
      }
    } catch (err) {
      logger.error('❌ Stylist auth error:', err);
      retryCount.current += 1; // Increment retry count on error
      setError('Failed to load stylist profile');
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
        fetchStylistUser();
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
  }, [clerkLoaded, clerkUser?.id, fetchStylistUser]); // Only depend on clerkUser.id, not the entire object

  return (
    <StylistAuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        refetch: fetchStylistUser,
      }}
    >
      {children}
    </StylistAuthContext.Provider>
  );
};
