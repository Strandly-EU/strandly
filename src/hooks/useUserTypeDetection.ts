import { useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';

export const useUserTypeDetection = () => {
  const { user } = useUser();
  const location = useLocation();

  const detectUserType = useCallback((): 'stylist' | 'client' | null => {
    if (!user) return null;

    // 1. Check metadata first (most reliable)
    const metadataUserType = user.unsafeMetadata?.userType || 
                            user.unsafeMetadata?.user_type || 
                            user.publicMetadata?.userType || 
                            user.publicMetadata?.user_type;
    
    if (metadataUserType === 'stylist' || metadataUserType === 'client') {
      return metadataUserType;
    }

    // 2. Check localStorage
    const localStorageUserType = localStorage.getItem('user_type');
    if (localStorageUserType === 'stylist' || localStorageUserType === 'client') {
      return localStorageUserType;
    }

    // 3. Check onboarding data in localStorage
    const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
    const clientOnboardingData = localStorage.getItem('clientOnboardingData');
    
    if (stylistOnboardingData) {
      return 'stylist';
    }
    if (clientOnboardingData) {
      return 'client';
    }

    // 4. Check current route
    if (location.pathname.includes('/stylist') || 
        location.pathname.includes('/onboarding/stylist') ||
        location.pathname.includes('/edit-stylist-profile') ||
        location.pathname.includes('/sign-up/stylist')) {
      return 'stylist';
    }
    
    if (location.pathname.includes('/client') || 
        location.pathname.includes('/onboarding/client') ||
        location.pathname.includes('/edit-client-profile') ||
        location.pathname.includes('/sign-up/client')) {
      return 'client';
    }

    // 5. Check if user has stylist-specific data in their profile
    const hasStylistData = user.firstName?.toLowerCase().includes('stylist') ||
                          user.lastName?.toLowerCase().includes('stylist') ||
                          user.primaryEmailAddress?.emailAddress?.includes('stylist') ||
                          user.unsafeMetadata?.isStylist === true;
    
    if (hasStylistData) {
      return 'stylist';
    }

    return null;
  }, [user, location.pathname]);

  const setUserType = useCallback(async (userType: 'stylist' | 'client'): Promise<boolean> => {
    if (!user) return false;

    try {
      // Update unsafe metadata
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: userType
        }
      });

      // Also set in localStorage as backup
      localStorage.setItem('user_type', userType);

      console.log(`✅ User type set to: ${userType}`);
      return true;
    } catch (error) {
      console.error('❌ Error setting user type:', error);
      return false;
    }
  }, [user]);

  const ensureUserType = useCallback(async (): Promise<'stylist' | 'client' | null> => {
    const detectedType = detectUserType();
    
    if (detectedType) {
      return detectedType;
    }

    // If no type detected, try to set based on current route
    const routeBasedType = location.pathname.includes('/stylist') ? 'stylist' : 'client';
    
    const success = await setUserType(routeBasedType);
    return success ? routeBasedType : null;
  }, [detectUserType, setUserType, location.pathname]);

  return {
    detectUserType,
    setUserType,
    ensureUserType
  };
};
