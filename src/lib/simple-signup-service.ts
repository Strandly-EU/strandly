import { logger } from '@/utils/logger';

import { simpleDirectusApi } from './simple-directus-api';

export interface SimpleStylistOnboardingData {
  first_name: string;
  last_name: string;
  phone_number: string;
  location: string;
  user_type: 'stylist';
  location_details?: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  } | null;
  experience: string;
    headline: string;
  specialties: string[];
  bio: string;
  social_instagram?: string;
  social_website?: string;
  social_tiktok?: string;
  social_links?: {
    instagram: string;
    website: string;
    tiktok: string;
  };
  services?: any[]; // Services added during onboarding
  avatar?: File | null;
  cover_image?: File | null;
  portfolio?: File[];
  // Image IDs (pre-uploaded images)
  cover_image_id?: string | null;
  portfolio_ids?: string[];
  account_type?: 'individual' | 'business';
  business_name?: string;
  business_license?: string;
}

export class SimpleSignupService {

  // Removed findOrCreateUser method - now using clerk_user_id directly as primary key

  static async createStylistUser(
    clerkUser: any,
    onboardingData: SimpleStylistOnboardingData
  ): Promise<{ success: boolean; error?: string; retryable?: boolean }> {
    try {
      logger.debug(`🔄 Creating stylist user and profile...`);
      
      // Step 1: Create user profile first (source of truth)
      logger.debug('📝 Step 1: Creating user profile...');
      const userProfile = await simpleDirectusApi.createUserProfile({
        clerk_user_id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        first_name: onboardingData.first_name,
        last_name: onboardingData.last_name,
        phone_number: onboardingData.phone_number || '',
        user_type: 'stylist',
        status: 'published', // Use 'published' to match schema requirements
        bio: onboardingData.bio || '',
      });

      if (!userProfile) {
        throw new Error('Failed to create user profile.');
      }

      logger.debug('✅ User profile created:', userProfile);

      // Step 2: Create stylist profile
      logger.debug('📝 Step 2: Creating stylist profile...');
      logger.debug('   Onboarding data business_name:', onboardingData.business_name);
      logger.debug('   Onboarding data first_name:', onboardingData.first_name);
      logger.debug('   Onboarding data last_name:', onboardingData.last_name);
      
      const stylistProfileData = {
        clerk_user_id: clerkUser.id,
        business_name: onboardingData.business_name || `${onboardingData.first_name} ${onboardingData.last_name}`,
        first_name: onboardingData.first_name,
        last_name: onboardingData.last_name,
        phone_number: onboardingData.phone_number || '',
        location_address: onboardingData.location_details?.address || onboardingData.location || '',
        location_latitude: onboardingData.location_details?.latitude || null,
        location_longitude: onboardingData.location_details?.longitude || null,
        years_experience: parseInt(onboardingData.experience) || 0,
        headline: onboardingData.headline || '',
        bio: onboardingData.bio || '',
        specialities: onboardingData.specialties || [],
        badges: onboardingData.specialties || [], // Using specialties as badges for now
        social_instagram: onboardingData.social_instagram || '',
        social_website: onboardingData.social_website || '',
        social_links: {
          ...(onboardingData.social_links || {}),
          phone: onboardingData.phone_number || '',
          email: clerkUser.emailAddresses[0]?.emailAddress || ''
        },
        ratings: 5, // Start with 5 stars for new stylists
        total_reviews: 0,
        total_bookings: 0,
        total_revenue: 0,
        is_featured: false,
        is_verified: false,
        is_online: true, // New stylists start as online
        status: 'published',
        price_range: '€€', // Default price range
        response_time: '24h', // Default response time
        languages: ['English'], // Default language
        certifications: [], // Empty initially
        last_active: new Date().toISOString(),
        account_type: onboardingData.account_type || 'individual',
        business_license: onboardingData.business_license || '',
      };
      
      logger.info('📝 Creating stylist profile with status:', stylistProfileData.status);
      logger.debug('📝 Full stylist profile data:', JSON.stringify(stylistProfileData, null, 2));
      
      const stylistProfile = await simpleDirectusApi.createStylistProfile(stylistProfileData);

      if (!stylistProfile) {
        logger.error('❌ Stylist profile creation returned null/undefined');
        throw new Error('Failed to create stylist profile.');
      }

      logger.info('✅ Stylist profile created successfully:', {
        id: stylistProfile.id,
        business_name: stylistProfile.business_name || stylistProfile.stylist_name,
        status: stylistProfile.status,
        clerk_user_id: stylistProfile.clerk_user_id
      });
      logger.debug('✅ Full stylist profile response:', stylistProfile);
      
      // Verify the status is correct
      if (stylistProfile.status !== 'published') {
        logger.error('❌ CRITICAL ERROR: Stylist created with wrong status!', {
          expected: 'published',
          actual: stylistProfile.status,
          id: stylistProfile.id
        });
      } else {
        logger.success('✅ Stylist created with correct status: published');
      }

      // Step 3: Handle images - use pre-uploaded IDs if available, otherwise upload files
      if (onboardingData.cover_image_id) {
        try {
          logger.debug('📤 Step 3: Updating stylist profile with pre-uploaded cover image ID...');
          await simpleDirectusApi.updateStylistCoverImageById(stylistProfile.id, onboardingData.cover_image_id);
          logger.debug('✅ Cover image linked successfully');
        } catch (error: any) {
          logger.error('❌ Failed to link cover image:', error);
          // Don't throw - profile creation succeeded, image can be added later
          logger.warn('⚠️ Continuing without cover image - user can add it later');
        }
      } else if (onboardingData.cover_image) {
        try {
          logger.debug('📤 Step 3: Uploading cover image file...');
          await simpleDirectusApi.uploadCoverImage(stylistProfile.id, onboardingData.cover_image);
          logger.debug('✅ Cover image uploaded and linked successfully');
        } catch (error: any) {
          logger.error('❌ Failed to upload cover image:', error);
          // Don't throw - profile creation succeeded, image can be added later
          logger.warn('⚠️ Continuing without cover image - user can add it later');
        }
      }

      if (onboardingData.portfolio_ids && onboardingData.portfolio_ids.length > 0) {
        try {
          logger.debug('📤 Step 4: Linking pre-uploaded portfolio images...');
          await simpleDirectusApi.linkPortfolioImagesByIds(stylistProfile.id, onboardingData.portfolio_ids);
          logger.debug('✅ Portfolio images linked successfully');
        } catch (error: any) {
          logger.error('❌ Failed to link portfolio images:', error);
          // Don't throw - profile creation succeeded, images can be added later
          logger.warn('⚠️ Continuing without portfolio images - user can add them later');
        }
      } else if (onboardingData.portfolio && onboardingData.portfolio.length > 0) {
        try {
          logger.debug('📤 Step 4: Uploading portfolio image files...');
          await simpleDirectusApi.uploadMultiplePortfolioImages(stylistProfile.id, onboardingData.portfolio);
          logger.debug('✅ Portfolio images uploaded and linked successfully');
        } catch (error: any) {
          logger.error('❌ Failed to upload portfolio images:', error);
          // Don't throw - profile creation succeeded, images can be added later
          logger.warn('⚠️ Continuing without portfolio images - user can add them later');
        }
      }

      logger.debug('✅ Stylist user and profile created successfully with images.');
      return { success: true };
      
    } catch (error: any) {
      logger.error(`❌ Stylist creation failed:`, error);
      return { success: false, error: error.message };
    }
  }

  static async createClientUser(
    clerkUser: any,
    clientData: {
      first_name: string;
      last_name: string;
      phone_number:string;
      hair_type?: string;
      hair_concerns?: string;
      favorite_styles?: string;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🔄 Creating client user and profile...');
      
      // Step 1: Create user profile first (source of truth)
      logger.debug('📝 Step 1: Creating user profile...');
      const userProfile = await simpleDirectusApi.createUserProfile({
        clerk_user_id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        first_name: clientData.first_name,
        last_name: clientData.last_name,
        phone_number: clientData.phone_number,
        user_type: 'client',
        status: 'published', // Use 'published' to match schema requirements
        bio: '',
      });

      if (!userProfile) {
        throw new Error('Failed to create user profile.');
      }

      logger.debug('✅ User profile created:', userProfile);

      // Step 2: Create client profile
      logger.debug('📝 Step 2: Creating client profile...');
      const clientProfile = await simpleDirectusApi.createClientProfile({
        clerk_user_id: clerkUser.id,
        first_name: clientData.first_name,
        last_name: clientData.last_name,
        phone_number: clientData.phone_number,
        hair_type: clientData.hair_type || '',
        hair_concerns: clientData.hair_concerns || '',
        favorite_styles: clientData.favorite_styles || '',
        preferences: {
          first_name: clientData.first_name,
          last_name: clientData.last_name,
          phone_number: clientData.phone_number,
          hair_type: clientData.hair_type,
          hair_concerns: clientData.hair_concerns,
          favorite_styles: clientData.favorite_styles,
        },
      });

      if (!clientProfile) {
        throw new Error('Failed to create client profile.');
      }

      logger.debug('✅ Client profile created:', clientProfile);
      logger.debug('✅ Client user and profile created successfully.');
      return { success: true };
      
    } catch (error: any) {
      logger.error('❌ Client creation failed:', error);
      return { success: false, error: error.message };
    }
  }
}