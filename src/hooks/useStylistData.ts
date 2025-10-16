import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { StylistWithProfileData, simpleDirectusApi } from '@/lib/simple-directus-api';
// import { unifiedDirectusApi } from '@/lib/unified-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUserTypeDetection } from '@/hooks/useUserTypeDetection';

export const useStylistData = () => {
  const { user } = useUser();
  const { showError } = useToastSimple();
  const { detectUserType, ensureUserType } = useUserTypeDetection();
  const [stylistData, setStylistData] = useState<StylistWithProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStylistData = async () => {
    if (!user) {
      console.log('🔍 useStylistData: No user, skipping fetch');
      setLoading(false);
      return;
    }

    // Use the new user type detection system
    let userType = await detectUserType();
    
    console.log('🔍 useStylistData: User type check:', { 
      detectedType: userType,
      unsafeMetadataUserType: user.unsafeMetadata?.userType,
      unsafeMetadataUser_type: user.unsafeMetadata?.user_type,
      publicMetadataUserType: user.publicMetadata?.userType,
      publicMetadataUser_type: user.publicMetadata?.user_type,
      localStorage: localStorage.getItem('user_type')
    });
    
    // If no user type detected, try to ensure it's set
    if (!userType) {
      console.log('🔍 useStylistData: No user type detected, attempting to ensure...');
      userType = await ensureUserType();
    }
    
    // Additional check: if still no user type, check if user has stylist onboarding data
    if (!userType) {
      const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
      if (stylistOnboardingData) {
        console.log('🔍 useStylistData: Found stylist onboarding data, treating as stylist');
        userType = 'stylist';
        // Set user type in metadata for future use
        try {
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: 'stylist'
            }
          });
          console.log('✅ User type set to stylist based on onboarding data');
        } catch (error) {
          console.warn('⚠️ Failed to set user type in metadata:', error);
        }
      }
    }
    
    if (userType !== 'stylist') {
      console.log('🔍 useStylistData: User is not a stylist:', userType);
      setLoading(false);
      return;
    }
    
    console.log('🔍 useStylistData: Fetching data for stylist:', user.id);
    
    try {
      setLoading(true);
      
      // Add timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        console.error('❌ useStylistData: Fetch timeout');
        setLoading(false);
        setStylistData(null);
      }, 10000); // 10 second timeout
      
      // First, check if user profile exists using robust API
      console.log('🔍 useStylistData: Checking user profile...');
      const { user: profileUser, error: profileError } = await robustDirectusApi.getUserByClerkId(user.id);
      
      if (profileError) {
        console.error('❌ useStylistData: Profile fetch error:', profileError);
        throw new Error(`Failed to fetch user profile: ${profileError}`);
      }
      
      // If no profile exists, create one
      if (!profileUser) {
        console.log('🔄 useStylistData: Creating new user profile');
        const { user: newUser, error: createError } = await robustDirectusApi.createUserFromClerk(user);
        
        if (createError || !newUser) {
          console.error('❌ useStylistData: Profile creation error:', createError);
          throw new Error(`Failed to create user profile: ${createError}`);
        }
        
        console.log('✅ useStylistData: User profile created:', newUser);
        // Update the profile user reference
        // profileUser = newUser; // This was causing the error, commenting out
      } else {
        console.log('✅ useStylistData: Found existing user profile:', profileUser);
      }

      // Now fetch stylist profile using robust API directly
      console.log('🔍 useStylistData: Fetching stylist profile using robust API...');
      const { profile: stylistProfile, error: stylistError } = await robustDirectusApi.getStylistProfile(user.id);
      
      if (stylistProfile && !stylistError) {
        console.log('✅ useStylistData: Found stylist profile:', stylistProfile);
        
        // Fetch portfolio images using robust API to ensure we get the latest data
        console.log('🔍 useStylistData: Fetching portfolio images...');
        const { images: portfolioImages, error: portfolioError } = await robustDirectusApi.getStylistPortfolio(user.id);
        
        if (portfolioError) {
          console.warn('⚠️ useStylistData: Portfolio fetch error:', portfolioError);
        } else {
          console.log('✅ useStylistData: Portfolio images loaded:', portfolioImages.length);
          // Update the stylist data with portfolio images
          stylistProfile.portfolio = portfolioImages;
        }
        
        // Create the stylist data structure
        const stylistData = {
          stylist: stylistProfile,
          profile: profileUser
        };
        
        setStylistData(stylistData);
      } else {
        // Create new stylist profile using robust API
        console.log('🔄 useStylistData: Creating new stylist profile');
        const { profile: newStylistProfile, error: stylistError } = await robustDirectusApi.createStylistProfile(user.id, {
          first_name: user.firstName,
          last_name: user.lastName,
          email: user.primaryEmailAddress?.emailAddress,
          business_name: `${user.firstName} ${user.lastName}`,
          bio: '',
          head_line: ''
        });

        if (stylistError || !newStylistProfile) {
          console.error('❌ useStylistData: Stylist profile creation error:', stylistError);
          throw new Error(`Failed to create stylist profile: ${stylistError}`);
        }

        console.log('✅ useStylistData: Stylist profile created:', newStylistProfile);

        // Fetch portfolio images for the new stylist
        console.log('🔍 useStylistData: Fetching portfolio images for new stylist...');
        const { images: portfolioImages, error: portfolioError } = await robustDirectusApi.getStylistPortfolio(user.id);
        
        if (portfolioError) {
          console.warn('⚠️ useStylistData: Portfolio fetch error for new stylist:', portfolioError);
        } else {
          console.log('✅ useStylistData: Portfolio images loaded for new stylist:', portfolioImages.length);
          newStylistProfile.portfolio = portfolioImages;
        }
        
        // Create the stylist data structure
        const stylistData = {
          stylist: newStylistProfile,
          profile: profileUser
        };
        
        setStylistData(stylistData);
      }
      
      clearTimeout(timeoutId); // Clear timeout on success
    } catch (error) {
      console.error('❌ useStylistData: Error fetching/creating stylist data:', error);
      showError("Failed to load or create stylist profile");
      setStylistData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStylistData();
  }, [user]);

  const updateStylistData = async (updates: Partial<any>) => {
    if (!user?.id) {
      console.error('No user ID available for update');
      return;
    }

    try {
      console.log('🔄 Updating stylist data:', updates);
      
      // Use robustDirectusApi to update the stylist profile
      const result = await robustDirectusApi.updateStylistProfile(user.id, updates);
      
      if (result.error) {
        throw new Error(result.error);
      }
      
      console.log('✅ Stylist data updated successfully');
      // Refetch the data to get the latest from the server
      await fetchStylistData();
    } catch (error) {
      console.error('❌ Error updating stylist data:', error);
      showError("Failed to update stylist data");
      throw error;
    }
  };

  return {
    stylistData,
    loading,
    refetch: fetchStylistData,
    updateStylistData
  };
};
