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
  head_line: string;
  specialties: string[];
  bio: string;
  avatar?: File | null;
  cover_image?: File | null;
  portfolio?: File[];
}

export class SimpleSignupService {

  private static async findOrCreateUser(clerkUser: any, userData: any, userType: 'stylist' | 'client') {
    const existingUsers = await simpleDirectusApi.readItems('user_profiles', {
      filter: { clerk_user_id: { _eq: clerkUser.id } },
    });

    if (existingUsers && existingUsers.length > 0) {
      console.log(`Found existing user profile for clerk_user_id: ${clerkUser.id}`);
      return existingUsers[0];
    }

    console.log(`No existing user found. Creating new user profile for clerk_user_id: ${clerkUser.id}`);
    const newUser = await simpleDirectusApi.createUserProfile({
      id: clerkUser.id,
      email: clerkUser.primaryEmailAddress?.emailAddress,
      first_name: userData.first_name,
      last_name: userData.last_name,
      phone_number: userData.phone_number,
      user_type: userType,
      status: 'active',
      bio: userData.bio,
    });

    if (!newUser) {
      throw new Error('Failed to create user profile in Directus.');
    }
    return newUser;
  }

  static async createStylistUser(
    clerkUser: any,
    onboardingData: SimpleStylistOnboardingData
  ): Promise<{ success: boolean; error?: string; retryable?: boolean }> {
    try {
      console.log(`🔄 Creating stylist user and profile...`);
      
      const unifiedUser = await this.findOrCreateUser(clerkUser, onboardingData, 'stylist');

      const stylistProfile = await simpleDirectusApi.createStylistProfile({
        clerk_user_id: unifiedUser.id,
        business_name: `${onboardingData.first_name} ${onboardingData.last_name}`,
        stylist_name: `${onboardingData.first_name} ${onboardingData.last_name}`,
        business_address: onboardingData.location_details?.address || onboardingData.location,
        business_phone: onboardingData.phone_number,
        ratings: 0,
        badges: onboardingData.specialties,
        bio: onboardingData.bio,
        head_line: onboardingData.head_line,
        is_featured: false,
        is_verified: false,
        is_top_rated: false,
        status: 'active',
      });

      if (!stylistProfile) {
        throw new Error('Failed to create stylist profile.');
      }

      // Upload images if they exist
      if (onboardingData.cover_image) {
        console.log('📤 Uploading cover image...');
        await simpleDirectusApi.uploadCoverImage(stylistProfile.id, onboardingData.cover_image);
      }

      if (onboardingData.portfolio && onboardingData.portfolio.length > 0) {
        console.log('📤 Uploading portfolio images...');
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
      
      const unifiedUser = await this.findOrCreateUser(clerkUser, clientData, 'client');

      const clientProfile = await simpleDirectusApi.createClientProfile({
        clerk_user_id: unifiedUser.id,
        preferences: {
          hair_type: clientData.hair_type,
          hair_concerns: clientData.hair_concerns,
          favorite_styles: clientData.favorite_styles,
        },
      });

      if (!clientProfile) {
        throw new Error('Failed to create client profile.');
      }

      console.log('✅ Client user and profile created successfully.');
      return { success: true };
      
    } catch (error: any) {
      console.error('❌ Client creation failed:', error);
      return { success: false, error: error.message };
    }
  }
}