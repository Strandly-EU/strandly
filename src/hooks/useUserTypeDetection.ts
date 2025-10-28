import { logger } from '@/utils/logger';

import { useCallback, useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { ClerkDirectusSync } from '@/lib/clerk-directus-sync';

export const useUserTypeDetection = () => {
  const { user } = useUser();
  const location = useLocation();
  const [userType, setUserTypeState] = useState<'stylist' | 'client' | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const detectUserType = useCallback(async (): Promise<'stylist' | 'client' | null> => {
    if (!user) return null;

    logger.debug('🔍 Detecting user type for user:', user.id);

    // 1. Check metadata first (most reliable)
    const metadataUserType = user.unsafeMetadata?.userType || 
                            user.unsafeMetadata?.user_type || 
                            user.publicMetadata?.userType || 
                            user.publicMetadata?.user_type;
    
    if (metadataUserType === 'stylist' || metadataUserType === 'client') {
      logger.debug('✅ User type detected from Clerk metadata:', metadataUserType);
      return metadataUserType;
    }

    // 1.5. Check Directus profiles as source of truth (simplified architecture)
    try {
      // Check if user has a stylist profile
      const stylistProfileResult = await robustDirectusApi.getStylistProfile(user.id);
      if (stylistProfileResult.profile) {
        logger.debug('✅ User type detected from stylist profile: stylist');
        // Update Clerk metadata to match Directus
        if (metadataUserType !== 'stylist') {
          logger.debug('🔄 Updating Clerk metadata to match stylist profile');
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: 'stylist',
              user_type: 'stylist'
            }
          });
        }
        return 'stylist';
      }
      
      // Check if user has a client profile
      const clientProfileResult = await ClerkDirectusSync.getClientProfile(user.id);
      if (clientProfileResult.profile) {
        logger.debug('✅ User type detected from client profile: client');
        // Update Clerk metadata to match Directus
        if (metadataUserType !== 'client') {
          logger.debug('🔄 Updating Clerk metadata to match client profile');
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: 'client',
              user_type: 'client'
            }
          });
        }
        return 'client';
      }
    } catch (error) {
      logger.warn('⚠️ Could not fetch user profiles from Directus:', error);
    }

    // 2. Check localStorage
    const localStorageUserType = localStorage.getItem('user_type');
    if (localStorageUserType === 'stylist' || localStorageUserType === 'client') {
      logger.debug('✅ User type detected from localStorage:', localStorageUserType);
      return localStorageUserType;
    }

    // 3. Check onboarding data in localStorage
    const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
    const clientOnboardingData = localStorage.getItem('clientOnboardingData');
    
    if (stylistOnboardingData) {
      try {
        const data = JSON.parse(stylistOnboardingData);
        if (data.account_type === 'Individual Stylist' || data.account_type === 'Business/Salon' || data.user_type === 'stylist') {
          logger.debug('✅ User type detected from stylist onboarding data:', 'stylist');
          return 'stylist';
        }
      } catch (error) {
        logger.warn('⚠️ Error parsing stylist onboarding data:', error);
      }
    }
    
    if (clientOnboardingData) {
      logger.debug('✅ User type detected from client onboarding data:', 'client');
      return 'client';
    }

    // 4. Check current route
    if (location.pathname.includes('/stylist') || 
        location.pathname.includes('/onboarding/stylist') ||
        location.pathname.includes('/edit-stylist-profile') ||
        location.pathname.includes('/sign-up/stylist') ||
        location.pathname.includes('/signup/stylist')) {
      logger.debug('✅ User type detected from route (stylist):', 'stylist');
      return 'stylist';
    }
    
    if (location.pathname.includes('/client') || 
        location.pathname.includes('/onboarding/client') ||
        location.pathname.includes('/edit-client-profile') ||
        location.pathname.includes('/sign-up/client') ||
        location.pathname.includes('/signup/client')) {
      logger.debug('✅ User type detected from route (client):', 'client');
      return 'client';
    }

    // 5. Check if user has stylist-specific data in their profile
    const hasStylistData = user.firstName?.toLowerCase().includes('stylist') ||
                          user.lastName?.toLowerCase().includes('stylist') ||
                          user.primaryEmailAddress?.emailAddress?.includes('stylist') ||
                          user.unsafeMetadata?.isStylist === true;
    
    if (hasStylistData) {
      logger.debug('✅ User type detected from profile data (stylist):', 'stylist');
      return 'stylist';
    }

    logger.debug('❌ No user type detected');
    return null;
  }, [user, location.pathname]);

  const setUserType = useCallback(async (userType: 'stylist' | 'client'): Promise<boolean> => {
    if (!user) return false;

    try {
      logger.debug(`🔄 Setting user type to: ${userType}`);

      // Update unsafe metadata for better reliability
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: userType,
          user_type: userType // Also set the alternative key
        }
      });

      // Set in localStorage as backup
      localStorage.setItem('user_type', userType);

      // If setting as stylist, also ensure stylist onboarding data is present
      if (userType === 'stylist') {
        const stylistData = localStorage.getItem('stylistOnboardingData');
        if (!stylistData) {
          // Create minimal stylist data if not present
          const minimalStylistData = {
            account_type: 'Individual Stylist',
            first_name: user.firstName || '',
            last_name: user.lastName || '',
            user_type: 'stylist'
          };
          localStorage.setItem('stylistOnboardingData', JSON.stringify(minimalStylistData));
        }
      }

      logger.debug(`✅ User type successfully set to: ${userType}`);
      return true;
    } catch (error) {
      logger.error('❌ Error setting user type:', error);
      
      // Fallback: at least set in localStorage
      try {
        localStorage.setItem('user_type', userType);
        logger.debug(`⚠️ Fallback: User type set in localStorage only: ${userType}`);
        return true;
      } catch (localError) {
        logger.error('❌ Error setting user type in localStorage:', localError);
        return false;
      }
    }
  }, [user]);

  const ensureUserType = useCallback(async (): Promise<'stylist' | 'client' | null> => {
    logger.debug('🔄 Ensuring user type is set...');
    
    const detectedType = await detectUserType();
    
    if (detectedType) {
      logger.debug('✅ User type already detected:', detectedType);
      return detectedType;
    }

    // If no type detected, try to set based on current route
    const routeBasedType = location.pathname.includes('/stylist') ? 'stylist' : 'client';
    logger.debug(`🔄 No user type detected, setting based on route: ${routeBasedType}`);
    
    const success = await setUserType(routeBasedType);
    if (success) {
      logger.debug(`✅ User type successfully ensured: ${routeBasedType}`);
      return routeBasedType;
    } else {
      logger.error('❌ Failed to ensure user type');
      return null;
    }
  }, [detectUserType, setUserType, location.pathname]);

  // Effect to detect user type on mount and when user changes
  useEffect(() => {
    const detectAndSetUserType = async () => {
      if (!user) {
        setUserTypeState(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const detectedType = await detectUserType();
        setUserTypeState(detectedType);
      } catch (error) {
        logger.error('Error detecting user type:', error);
        setUserTypeState(null);
      } finally {
        setIsLoading(false);
      }
    };

    detectAndSetUserType();
  }, [user, detectUserType]);

  return {
    userType,
    isLoading,
    detectUserType,
    setUserType,
    ensureUserType
  };
};
