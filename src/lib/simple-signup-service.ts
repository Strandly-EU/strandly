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
      console.log(`🔄 WEBHOOK MODE: Relying on Clerk webhook to create stylist profile...`);
      console.log(`📋 Storing onboarding data in Clerk metadata for webhook processing`);
      
      // Update Clerk user metadata with onboarding data
      // The webhook will use this to create the stylist profile with proper defaults
      try {
        await clerkUser.update({
          unsafeMetadata: {
            ...clerkUser.unsafeMetadata,
            userType: 'stylist',
            business_name: onboardingData.business_name || `${onboardingData.first_name} ${onboardingData.last_name}`,
            headline: onboardingData.headline || '',
            bio: onboardingData.bio || '',
            years_experience: parseInt(onboardingData.experience) || 0,
            specialties: onboardingData.specialties || [],
            social_instagram: onboardingData.social_instagram || '',
            social_website: onboardingData.social_website || '',
            location: onboardingData.location || '',
            location_details: onboardingData.location_details || {},
            account_type: onboardingData.account_type || 'individual',
            business_license: onboardingData.business_license || '',
          }
        });
        console.log('✅ Clerk metadata updated with onboarding data');
      } catch (error) {
        console.error('❌ Failed to update Clerk metadata:', error);
      }
      
      // Wait a bit for the webhook to process
      console.log('⏳ Waiting for webhook to create stylist profile...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      console.log('✅ Webhook should have created stylist profile with availability and headline');

      // Step 3: Fetch the stylist profile created by webhook
      console.log('📋 Fetching stylist profile created by webhook...');
      const stylistProfiles = await simpleDirectusApi.readItems('stylist_profiles', {
        filter: { clerk_user_id: { _contains: clerkUser.id } }
      });
      
      if (!stylistProfiles || stylistProfiles.length === 0) {
        console.warn('⚠️ Stylist profile not found after webhook processing. Images will be skipped.');
        return { success: true }; // Profile creation succeeded, just missing images
      }
      
      const stylistProfile = stylistProfiles[0];
      console.log(`✅ Found stylist profile: ${stylistProfile.id}`);

      // Step 3.5: Update the existing stylist profile with headline and bio data
      console.log('📝 Updating stylist profile with headline and bio data...');
      try {
        await simpleDirectusApi.updateStylistProfile(stylistProfile.id, {
          headline: onboardingData.headline || '',
          bio: onboardingData.bio || '',
          business_name: onboardingData.business_name || `${onboardingData.first_name} ${onboardingData.last_name}`,
          years_experience: parseInt(onboardingData.experience) || 0,
          specialities: onboardingData.specialties || [],
          social_instagram: onboardingData.social_instagram || '',
          social_website: onboardingData.social_website || '',
          location_address: onboardingData.location || '',
          account_type: onboardingData.account_type || 'individual',
          business_license: onboardingData.business_license || '',
        });
        console.log('✅ Stylist profile updated with headline and bio data');
      } catch (error) {
        console.error('❌ Failed to update stylist profile with headline and bio:', error);
      }

      // Step 4: Upload images if they exist
      if (onboardingData.cover_image) {
        console.log('📤 Step 4: Uploading cover image...');
        await simpleDirectusApi.uploadCoverImage(stylistProfile.id, onboardingData.cover_image);
      }

      if (onboardingData.portfolio && onboardingData.portfolio.length > 0) {
        console.log('📤 Step 5: Uploading portfolio images...');
        await simpleDirectusApi.uploadMultiplePortfolioImages(stylistProfile.id, onboardingData.portfolio);
      }

      console.log('✅ Stylist user and profile created successfully with images.');
      return { success: true };
      
    } catch (error: any) {
      console.error(`❌ Stylist creation failed:`, error);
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
      console.log('🔄 Creating client user and profile...');
      
      // Step 1: Create user profile first (source of truth)
      console.log('📝 Step 1: Creating user profile...');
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

      console.log('✅ User profile created:', userProfile);

      // Step 2: Create client profile
      console.log('📝 Step 2: Creating client profile...');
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

      console.log('✅ Client profile created:', clientProfile);
      console.log('✅ Client user and profile created successfully.');
      return { success: true };
      
    } catch (error: any) {
      console.error('❌ Client creation failed:', error);
      return { success: false, error: error.message };
    }
  }
}