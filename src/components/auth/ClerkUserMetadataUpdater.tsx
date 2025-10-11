import { useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';

export const ClerkUserMetadataUpdater = ({ children }: { children: React.ReactNode }) => {
  const { user } = useUser();
  const location = useLocation();

  useEffect(() => {
    const updateUserType = async () => {
      if (!user) return;

      // Check if user type is already set
      const currentUserType = user.unsafeMetadata?.userType || user.publicMetadata?.userType;
      
      if (currentUserType) {
        console.log(`✅ User type already set to: ${currentUserType}`);
        return;
      }

      // Determine user type based on multiple sources
      let userType: string | null = null;
      
      // 1. Check current route
      if (location.pathname.includes('/onboarding/stylist') || 
          location.pathname.includes('/edit-stylist-profile') ||
          location.pathname.includes('/sign-up/stylist') ||
          location.pathname.includes('/stylist')) {
        userType = 'stylist';
      } else if (location.pathname.includes('/onboarding/client') || 
                 location.pathname.includes('/edit-client-profile') ||
                 location.pathname.includes('/sign-up/client') ||
                 location.pathname.includes('/client')) {
        userType = 'client';
      }
      
      // 2. Check if user has stylist-specific data in their profile
      if (!userType) {
        // Check if user has stylist-related fields or data
        const hasStylistData = user.firstName?.toLowerCase().includes('stylist') ||
                              user.lastName?.toLowerCase().includes('stylist') ||
                              user.primaryEmailAddress?.emailAddress?.includes('stylist') ||
                              user.unsafeMetadata?.isStylist === true;
        
        if (hasStylistData) {
          userType = 'stylist';
        }
      }
      
      // 3. Check localStorage for onboarding data
      if (!userType) {
        const stylistData = localStorage.getItem('stylistOnboardingData');
        const clientData = localStorage.getItem('clientOnboardingData');
        
        if (stylistData) {
          userType = 'stylist';
        } else if (clientData) {
          userType = 'client';
        }
      }

      // Update user type if we determined it
      if (userType) {
        try {
          console.log('🔧 [ClerkUserMetadataUpdater] Setting userType', { userType, path: location.pathname });
          // Update unsafe metadata first
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: userType
            }
          });

          // Then update public metadata
          await user.update({
            // publicMetadata: {
            //   ...user.publicMetadata,
            //   userType: userType
            // }
          });
          console.log('✅ [ClerkUserMetadataUpdater] userType set successfully in both metadata');
        } catch (error) {
          console.error('❌ Error setting user type:', error);
        }
      } else {
        console.log('⚠️ [ClerkUserMetadataUpdater] Could not determine user type');
      }
    };

    updateUserType();
  }, [user, location.pathname]);

  return <>{children}</>;
};