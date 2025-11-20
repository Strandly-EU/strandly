import { logger } from '@/utils/logger';

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { StylistWithProfileData } from '@/lib/simple-directus-api';
// import { unifiedDirectusApi } from '@/lib/unified-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUserTypeDetection } from '@/hooks/useUserTypeDetection';

export const useStylistData = () => {
  const { user } = useUser();
  const { showSuccess, showError } = useToastSimple();
  const { detectUserType, ensureUserType } = useUserTypeDetection();
  const [stylistData, setStylistData] = useState<StylistWithProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStylistData = async () => {
    if (!user) {
      logger.debug('🔍 useStylistData: No user, skipping fetch');
      setLoading(false);
      return;
    }

    // Use the new user type detection system
    let userType = await detectUserType();

    logger.debug('🔍 useStylistData: User type check:', {
      detectedType: userType,
      unsafeMetadataUserType: user.unsafeMetadata?.userType,
      unsafeMetadataUser_type: user.unsafeMetadata?.user_type,
      publicMetadataUserType: user.publicMetadata?.userType,
      publicMetadataUser_type: user.publicMetadata?.user_type,
      localStorage: localStorage.getItem('user_type')
    });

    // If no user type detected, try to ensure it's set
    if (!userType) {
      logger.debug('🔍 useStylistData: No user type detected, attempting to ensure...');
      userType = await ensureUserType();
    }

    // Additional check: if still no user type, check if user has stylist onboarding data
    if (!userType) {
      const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
      if (stylistOnboardingData) {
        logger.debug('🔍 useStylistData: Found stylist onboarding data, treating as stylist');
        userType = 'stylist';
        // Set user type in metadata for future use
        try {
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: 'stylist'
            }
          });
          logger.debug('✅ User type set to stylist based on onboarding data');
        } catch (error) {
          logger.warn('⚠️ Failed to set user type in metadata:', error);
        }
      }
    }

    if (userType !== 'stylist') {
      logger.debug('🔍 useStylistData: User is not a stylist:', userType);
      setLoading(false);
      return;
    }

    logger.debug('🔍 useStylistData: Fetching data for stylist:', user.id);

    try {
      setLoading(true);

      // Add timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        logger.error('❌ useStylistData: Fetch timeout');
        setLoading(false);
        setStylistData(null);
      }, 10000); // 10 second timeout

      // Skip user_profiles lookup - work directly with stylist_profiles using clerk_user_id
      logger.debug('🔍 useStylistData: Working directly with stylist_profiles using clerk_user_id:', user.id);

      // Now fetch stylist profile using robust API directly
      logger.debug('🔍 useStylistData: Fetching stylist profile using robust API...');
      const { profile: stylistProfile, error: stylistError } = await robustDirectusApi.getStylistProfile(user.id);

      if (stylistProfile && !stylistError) {
        logger.debug('✅ useStylistData: Found stylist profile:', stylistProfile);

        // Check for pending images in localStorage and link them if they exist
        const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
        if (stylistOnboardingData) {
          try {
            const onboardingData = JSON.parse(stylistOnboardingData);
            const { cover_image_id, portfolio_ids } = onboardingData;

            if (cover_image_id || (portfolio_ids && portfolio_ids.length > 0)) {
              logger.debug('📸 useStylistData: Found pending images in localStorage, linking them...', {
                hasCoverImage: !!cover_image_id,
                portfolioCount: portfolio_ids?.length || 0
              });

              try {
                // Import simpleDirectusApi for image linking
                const { simpleDirectusApi } = await import('@/lib/simple-directus-api');

                // Link cover image if available
                if (cover_image_id && stylistProfile.id) {
                  logger.debug('📸 Linking cover image:', cover_image_id);
                  await simpleDirectusApi.updateStylistCoverImageById(stylistProfile.id, cover_image_id);
                  logger.debug('✅ Cover image linked successfully');

                  // Update the stylist profile object
                  stylistProfile.cover_image = cover_image_id;
                }

                // Link portfolio images if available
                if (portfolio_ids && portfolio_ids.length > 0 && stylistProfile.id) {
                  logger.debug('📸 Linking portfolio images:', portfolio_ids);
                  await simpleDirectusApi.linkPortfolioImagesByIds(stylistProfile.id, portfolio_ids);
                  logger.debug('✅ Portfolio images linked successfully');
                }

                // Remove image IDs from localStorage after successful linking
                const updatedOnboardingData = { ...onboardingData };
                delete updatedOnboardingData.cover_image_id;
                delete updatedOnboardingData.portfolio_ids;
                delete updatedOnboardingData.imagesReady;
                localStorage.setItem('stylistOnboardingData', JSON.stringify(updatedOnboardingData));
                logger.debug('🧹 Removed image IDs from localStorage after successful linking');

                showSuccess('Images linked successfully!');

                // Refetch the stylist profile to get the updated images
                logger.debug('🔄 Refetching stylist profile after image linking...');
                const { profile: updatedProfile } = await robustDirectusApi.getStylistProfile(user.id);
                if (updatedProfile) {
                  stylistProfile.cover_image = updatedProfile.cover_image || stylistProfile.cover_image;
                  logger.debug('✅ Stylist profile refreshed with linked images');
                }
              } catch (imageLinkError) {
                logger.error('❌ useStylistData: Failed to link pending images:', imageLinkError);
                // Don't fail the whole operation - images can be linked later
              }
            }
          } catch (parseError) {
            logger.warn('⚠️ useStylistData: Failed to parse onboarding data:', parseError);
          }
        }

        // Fetch portfolio images using robust API to ensure we get the latest data
        logger.debug('🔍 useStylistData: Fetching portfolio images...');
        const { images: portfolioImages, error: portfolioError } = await robustDirectusApi.getStylistPortfolio(user.id);

        if (portfolioError) {
          logger.warn('⚠️ useStylistData: Portfolio fetch error:', portfolioError);
        } else {
          logger.debug('✅ useStylistData: Portfolio images loaded:', portfolioImages.length);
          // Update the stylist data with portfolio images
          stylistProfile.portfolio = portfolioImages;
        }

        // Create the stylist data structure
        const stylistData = {
          stylist: stylistProfile,
          profile: {
            first_name: stylistProfile.first_name || '',
            last_name: stylistProfile.last_name || '',
            email: user.emailAddresses[0]?.emailAddress || '',
            bio: stylistProfile.bio || '',
            headline: stylistProfile.headline || '',
            phone_number: stylistProfile.phone_number || ''
          }
        };

        logger.debug('🔍 useStylistData: Phone number in stylist data:', {
          phone_number: stylistProfile.phone_number,
          phone_type: typeof stylistProfile.phone_number,
          phone_length: stylistProfile.phone_number?.length
        });

        setStylistData(stylistData);
      } else {
        // Check if there's signup data in localStorage first
        const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
        let signupData = null;

        if (stylistOnboardingData) {
          try {
            signupData = JSON.parse(stylistOnboardingData);
            logger.debug('📦 useStylistData: Found signup data in localStorage:', signupData);
          } catch (error) {
            logger.warn('⚠️ useStylistData: Failed to parse signup data:', error);
          }
        }

        // Create new stylist profile using robust API with signup data if available
        logger.debug('🔄 useStylistData: Creating new stylist profile');
        const { profile: newStylistProfile, error: stylistError } = await robustDirectusApi.createStylistProfile(user.id, {
          first_name: signupData?.first_name || user.firstName,
          last_name: signupData?.last_name || user.lastName,
          email: user.primaryEmailAddress?.emailAddress,
          business_name: signupData?.business_name || `${user.firstName} ${user.lastName}`,
          bio: signupData?.bio || '',
          headline: signupData?.headline || '',
          phone_number: signupData?.phone_number || user.phoneNumbers[0]?.phoneNumber || ''
        });

        // Sync metadata to Clerk for webhook to pick up
        try {
          const metadataUpdates: any = {};
          if (signupData?.headline) metadataUpdates.headline = signupData.headline;
          if (signupData?.phone_number) metadataUpdates.phone_number = signupData.phone_number;

          if (Object.keys(metadataUpdates).length > 0) {
            logger.debug('🔄 useStylistData: Syncing signup data to Clerk metadata for webhook...', metadataUpdates);
            await user.update({
              unsafeMetadata: {
                ...user.unsafeMetadata,
                ...metadataUpdates
              }
            });
            logger.debug('✅ Clerk metadata updated with signup data');
          }
        } catch (metaError) {
          logger.warn('⚠️ Failed to sync metadata to Clerk:', metaError);
        }

        if (stylistError || !newStylistProfile) {
          logger.error('❌ useStylistData: Stylist profile creation error:', stylistError);

          // If it's a duplicate key error, try to update the existing profile
          if (stylistError && typeof stylistError === 'string' && (stylistError as string).includes('duplicate')) {
            logger.debug('🔄 useStylistData: Duplicate profile detected, trying to update existing profile...');

            // Try to fetch the existing profile and update it
            try {
              const { profile: existingProfile, error: fetchError } = await robustDirectusApi.getStylistProfile(user.id);

              if (existingProfile && !fetchError) {
                logger.debug('✅ useStylistData: Found existing profile, updating with signup data...');

                // Update the existing profile with signup data
                const updateData = {
                  bio: signupData?.bio || existingProfile.bio || '',
                  headline: signupData?.headline || existingProfile.headline || '',
                  first_name: signupData?.first_name || existingProfile.first_name || user.firstName,
                  last_name: signupData?.last_name || existingProfile.last_name || user.lastName,
                  phone_number: signupData?.phone_number || existingProfile.phone_number || user.phoneNumbers[0]?.phoneNumber || ''
                };

                const { profile: updatedProfile, error: updateError } = await robustDirectusApi.updateStylistProfile(user.id, updateData);

                if (updatedProfile && !updateError) {
                  logger.debug('✅ useStylistData: Profile updated successfully with signup data');
                  // Continue with the updated profile
                  const stylistData = {
                    stylist: updatedProfile,
                    profile: {
                      first_name: updatedProfile.first_name || '',
                      last_name: updatedProfile.last_name || '',
                      email: user.emailAddresses[0]?.emailAddress || '',
                      bio: updatedProfile.bio || '',
                      headline: updatedProfile.headline || '',
                      phone_number: updatedProfile.phone_number || ''
                    }
                  };

                  setStylistData(stylistData);

                  // Clear the signup data from localStorage since it's now in the database
                  localStorage.removeItem('stylistOnboardingData');
                  logger.debug('🧹 useStylistData: Cleared signup data from localStorage');

                  return;
                }
              }
            } catch (updateError) {
              logger.warn('⚠️ useStylistData: Failed to update existing profile:', updateError);
            }
          }

          throw new Error(`Failed to create stylist profile: ${stylistError}`);
        }

        logger.debug('✅ useStylistData: Stylist profile created:', newStylistProfile);

        // Check if this is webhook mode
        if (newStylistProfile && 'created_via_webhook' in newStylistProfile) {
          logger.debug('🔄 useStylistData: Webhook mode detected, using mock data structure');

          // Create a proper mock stylist object for webhook mode
          const mockStylist = {
            id: 0, // Temporary ID for webhook mode
            user_id: 0, // Temporary ID for webhook mode
            clerk_user_id: newStylistProfile.clerk_user_id,
            first_name: newStylistProfile.first_name || '',
            last_name: newStylistProfile.last_name || '',
            business_name: newStylistProfile.business_name || '',
            phone_number: '', // Will be filled by webhook
            headline: newStylistProfile.headline || '',
            bio: newStylistProfile.bio || '',
            ratings: 5.0,
            total_reviews: 0,
            total_bookings: 0,
            total_revenue: 0,
            years_experience: 0,
            specialities: [],
            badges: [],
            services: [],
            availability: null,
            cover_image: '',
            portfolio: [],
            social_instagram: '',
            social_website: '',
            social_links: null,
            location_latitude: 0,
            location_longitude: 0,
            is_featured: false,
            is_verified: false,
            is_online: false,
            status: 'published' as const,
            metadata: null,
            date_created: new Date().toISOString(),
            date_updated: new Date().toISOString(),
            account_type: 'individual' as const,
            business_license: '',
            business_website: '',
            created_via_webhook: true
          };

          // Create the stylist data structure for webhook mode
          const stylistData = {
            stylist: mockStylist,
            profile: {
              first_name: newStylistProfile.first_name || '',
              last_name: newStylistProfile.last_name || '',
              email: user.emailAddresses[0]?.emailAddress || '',
              bio: newStylistProfile.bio || '',
              phone_number: '' // Will be filled by webhook
            }
          };

          setStylistData(stylistData);
        } else {
          // Normal mode - fetch portfolio images for the new stylist
          logger.debug('🔍 useStylistData: Fetching portfolio images for new stylist...');
          const { images: portfolioImages, error: portfolioError } = await robustDirectusApi.getStylistPortfolio(user.id);

          if (portfolioError) {
            logger.warn('⚠️ useStylistData: Portfolio fetch error for new stylist:', portfolioError);
          } else {
            logger.debug('✅ useStylistData: Portfolio images loaded for new stylist:', portfolioImages.length);
            if (newStylistProfile && 'portfolio' in newStylistProfile) {
              (newStylistProfile as any).portfolio = portfolioImages;
            }
          }

          // Create the stylist data structure
          const stylistData = {
            stylist: newStylistProfile,
            profile: {
              first_name: (newStylistProfile as any)?.first_name || '',
              last_name: (newStylistProfile as any)?.last_name || '',
              email: user.emailAddresses[0]?.emailAddress || '',
              bio: (newStylistProfile as any)?.bio || '',
              phone_number: (newStylistProfile as any)?.phone_number || ''
            }
          };

          setStylistData(stylistData);
        }
      }

      clearTimeout(timeoutId); // Clear timeout on success
    } catch (error) {
      logger.error('❌ useStylistData: Error fetching/creating stylist data:', error);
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
      logger.error('No user ID available for update');
      showError("Authentication Error", "Please log in again to update your profile.");
      return;
    }

    try {
      logger.debug('🔄 Updating stylist data:', updates);
      logger.debug('🔄 Phone number details:', {
        phone_number: updates.phone_number,
        phone_type: typeof updates.phone_number,
        phone_length: updates.phone_number?.length
      });

      // Optimistic update
      setStylistData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stylist: {
            ...prev.stylist,
            ...updates
          }
        };
      });

      // Use robustDirectusApi to update the stylist profile
      const result = await robustDirectusApi.updateStylistProfile(user.id, updates);

      if (result.error) {
        throw new Error(result.error);
      }

      logger.debug('✅ Stylist data updated successfully');
      showSuccess("Profile Updated", "Your stylist profile has been updated successfully.");

      // Refetch the data to get the latest from the server
      await fetchStylistData();
    } catch (error) {
      logger.error('❌ Error updating stylist data:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showError("Update Failed", `Failed to update stylist data: ${errorMessage}`);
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
