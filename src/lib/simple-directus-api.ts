import { createDirectus, rest, createItem, readItem, readItems, updateItem, deleteItem, staticToken } from '@directus/sdk';
import { logger } from '@/utils/logger';

export interface SimpleStylist {
  id: number;
  user_id: number;
  clerk_user_id: string;
  first_name?: string;
  last_name?: string;
  business_name?: string;
  phone_number?: string;
  headline?: string;
  bio?: string;
  ratings: number;
  total_reviews: number;
  total_bookings?: number;
  total_revenue?: number;
  years_experience?: number;
  specialities?: string[];
  badges?: string[];
  services?: any[];
  availability?: any;
  cover_image?: string;
  portfolio?: any[];
  social_instagram?: string;
  social_website?: string;
  social_links?: any;
  location_latitude?: number;
  location_longitude?: number;
  is_featured?: boolean;
  is_verified?: boolean;
  is_online?: boolean;
  status: 'draft' | 'published' | 'archived';
  metadata?: any;
  date_created?: string;
  date_updated?: string;
  // Account type fields
  account_type: 'individual' | 'business';
  business_license?: string;
  business_website?: string;
  business_description?: string;
  number_of_stylists?: number;
  business_hours?: any;
  business_amenities?: string[];
  stylist_license?: string;
  stylist_specialties?: string[];
  stylist_certifications?: string[];
  // Additional properties used in components
  stylist_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  social_facebook?: string;
  social_whatsapp?: string;
  stylist_profile_picture_url?: string;
  location_city?: string;
  location_country?: string;
  location_postal_code?: string;
  location_address?: string;
  service_postal_codes?: string[];
  service_radius_km?: number;
}

export interface SimpleProfile {
  id?: string; // Made optional since we're creating from stylist data
  user_id?: string; // Made optional since we're using clerk_user_id directly
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string;
  bio?: string;
  email?: string; // Added email field
  headline?: string; // Added headline field
  date_created?: string; // Made optional
  date_updated?: string;
}

export interface StylistWithProfile {
  stylist: SimpleStylist;
  profile: SimpleProfile;
}

export interface SimpleService {
  id: number;
  name: string;
  description: string;
  price: string; // Changed from number to string (decimal)
  currency: string;
  price_is_from: boolean;
  duration_minutes: number | null;
  is_active: boolean;
  buffer_time_after?: number | null;
  requires_confirmation: boolean;
  display_order?: number | null;
  cover?: string | null;
  date_created?: string;
  date_updated?: string;
}

export interface SimplePortfolioImage {
  id: number; // This is the ID of the junction record
  directus_files_id: string;
  url: string;
}

export interface SimpleBusinessHours {
  [key: string]: {
    start: string;
    end: string;
    enabled: boolean;
  };
}

// Type for real data only
export type StylistWithProfileData = StylistWithProfile;

// Directus configuration
// Create proper URL for Directus SDK
const getDirectusUrl = () => {
  const baseUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
  
  logger.debug('🔍 getDirectusUrl - baseUrl:', baseUrl);
  logger.debug('🔍 getDirectusUrl - baseUrl type:', typeof baseUrl);
  logger.debug('🔍 getDirectusUrl - baseUrl length:', baseUrl?.length);
  logger.debug('🔍 getDirectusUrl - window.location:', typeof window !== 'undefined' ? window.location?.origin : 'undefined');
  
  // In development, ALWAYS use the proxy to avoid CORS issues
  if (import.meta.env.DEV) {
    const proxyUrl = `${window.location.origin}/api`;
    logger.debug('🔍 getDirectusUrl - Development mode, using proxy:', proxyUrl);
    return proxyUrl;
  }
  
  // In production, use the full absolute URL
  return baseUrl;
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = (
  import.meta.env.VITE_DIRECTUS_TOKEN ||
  import.meta.env.VITE_DIRECTUS_STATIC_TOKEN ||
  'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW' ||
  (typeof window !== 'undefined'
    ? (new URLSearchParams(window.location.search).get('access_token') ||
       window.localStorage?.getItem('VITE_DIRECTUS_TOKEN') || '')
    : '')
);

logger.info('🔍 Final DIRECTUS_URL:', DIRECTUS_URL);
logger.info('🔍 Final DIRECTUS_TOKEN:', DIRECTUS_TOKEN ? 'Present' : 'Missing');

// No longer throwing an error if token is missing.
// The app will now attempt to make public, unauthenticated requests.
// This requires the 'Public' role in Directus to have the correct read permissions.
if (!DIRECTUS_URL) {
  logger.error('❌ Missing required environment variable: VITE_DIRECTUS_URL');
  throw new Error('Missing required environment variable: VITE_DIRECTUS_URL');
}

// Remove the localhost proxy forcing logic, as the Vite proxy should handle it
const DIRECTUS_URL_FINAL = DIRECTUS_URL;

// Initialize Directus client
let directus = createDirectus(DIRECTUS_URL_FINAL).with(rest());

// Conditionally add static token if it exists
if (DIRECTUS_TOKEN) {
  directus = directus.with(staticToken(DIRECTUS_TOKEN));
}
  
logger.info('✅ Directus client initialized with URL:', DIRECTUS_URL_FINAL);

export const simpleDirectusApi = {
  async readItems(collection: string, query: { filter: object }): Promise<any[]> {
    try {
      const response = await directus.request(readItems(collection, query));
      return response || [];
    } catch (error: any) {
      logger.error(`❌ Failed to read items from ${collection}:`, error);
      
      // Check if it's a 403 permission error
      if (error?.response?.status === 403) {
        logger.warn(`⚠️ Permission denied: API token lacks read permissions for ${collection}`);
        logger.warn('⚠️ This is likely a backend configuration issue');
        logger.warn('⚠️ Returning empty array to allow flow to continue');
        
        // Return empty array to allow the flow to continue
        return [];
      }
      
      // Re-throw the error to be handled by the calling function
      throw error;
    }
  },

  async getUserProfileByClerkId(clerkUserId: string): Promise<any> {
    try {
      logger.debug('🔍 Fetching user profile by Clerk ID:', clerkUserId);
      
      const response = await directus.request(readItems('user_profiles', {
        filter: { clerk_user_id: { _eq: clerkUserId } },
        limit: 1
      }));
      
      if (response && response.length > 0) {
        logger.debug('✅ Found user profile:', response[0]);
        return response[0];
      }
      
      logger.debug('❌ No user profile found for Clerk ID:', clerkUserId);
      return null;
    } catch (error: any) {
      logger.error('❌ Failed to fetch user profile by Clerk ID:', error);
      return null;
    }
  },

  async createUserProfile(userData: {
    clerk_user_id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    user_type: 'stylist' | 'client';
    status?: string;
    bio?: string;
  }): Promise<any> {
    // Prepare data according to schema requirements
    const profileData = {
      clerk_user_id: userData.clerk_user_id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      phone_number: userData.phone_number,
      user_type: userData.user_type,
      status: userData.status || 'published', // Use 'published' instead of 'active'
      bio: userData.bio || '',
      preferred_language: 'en', // Add default language
      timezone: 'Europe/Berlin' // Add default timezone
    };
    
    try {
      logger.debug('🔄 Creating user profile:', userData);
      logger.debug('📋 Prepared profile data:', profileData);
      
      // Try SDK call first
      try {
        const response = await directus.request(createItem('user_profiles', profileData));
        logger.success('✅ User profile created via SDK:', response);
        return response;
      } catch (sdkError: any) {
        logger.warn('⚠️ SDK call failed, trying direct API call:', sdkError?.message);
        
        // Fallback to direct API call
        const directResponse = await fetch(`${getDirectusUrl()}/items/user_profiles`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(profileData)
        });
        
        if (!directResponse.ok) {
          const errorData = await directResponse.json().catch(() => ({}));
          const error = new Error(`Direct API call failed: ${directResponse.status} ${directResponse.statusText}`);
          (error as any).response = {
            status: directResponse.status,
            data: errorData
          };
          throw error;
        }
        
        const directData = await directResponse.json();
        logger.success('✅ User profile created via direct API:', directData);
        return directData.data || directData;
      }
    } catch (error: any) {
      // Check if it's a 403 permission error first
      if (error?.response?.status === 403) {
        logger.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
        logger.warn('⚠️ This is likely a backend configuration issue');
        logger.warn('⚠️ User can still proceed with authentication');
        
        // Return a mock response to allow the flow to continue
        return {
          clerk_user_id: profileData.clerk_user_id,
          email: profileData.email,
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          phone_number: profileData.phone_number,
          user_type: profileData.user_type,
          status: profileData.status,
          bio: profileData.bio,
          preferred_language: profileData.preferred_language,
          timezone: profileData.timezone,
          created_via_fallback: true
        };
      }
      
      // Check if it's a 400 bad request error
      if (error?.response?.status === 400) {
        logger.warn('⚠️ Bad Request: Invalid data sent to user_profiles');
        logger.warn('⚠️ Data being sent:', profileData);
        logger.warn('⚠️ Error details:', error?.response?.data);
        
        // Check if it's a unique constraint violation (user already exists)
        const errorData = error?.response?.data;
        if (errorData?.errors?.[0]?.extensions?.code === 'RECORD_NOT_UNIQUE') {
          logger.debug('✅ User already exists, fetching existing profile...');
          try {
            // Try to fetch the existing user profile
            const existingUser = await this.getUserProfileByClerkId(profileData.clerk_user_id);
            if (existingUser) {
              logger.success('✅ Found existing user profile:', existingUser);
              return existingUser;
            }
          } catch (fetchError) {
            logger.warn('⚠️ Failed to fetch existing user profile:', fetchError);
          }
        }
        
        logger.warn('⚠️ This might be due to missing required fields or invalid field values');
        
        // Return a mock response to allow the flow to continue
        return {
          clerk_user_id: profileData.clerk_user_id,
          email: profileData.email,
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          phone_number: profileData.phone_number,
          user_type: profileData.user_type,
          status: profileData.status,
          bio: profileData.bio,
          preferred_language: profileData.preferred_language,
          timezone: profileData.timezone,
          created_via_fallback: true
        };
      }
      
      // Log other errors
      logger.error('❌ Failed to create user profile:', error);
      logger.error('❌ Error response:', error?.response?.data);
      throw error;
    }
  },


  async createStylistProfile(stylistData: {
    clerk_user_id: string;
    business_name: string;
    first_name: string;
    last_name: string;
    phone_number?: string;
    location_address: string;
    location_latitude?: number | null;
    location_longitude?: number | null;
    years_experience?: number;
    headline: string;
    bio: string;
    specialities?: string[];
    badges: string[];
    social_instagram?: string;
    social_website?: string;
    social_links?: any;
    ratings: number;
    total_reviews?: number;
    total_bookings?: number;
    total_revenue?: number;
    is_featured: boolean;
    is_verified: boolean;
    is_online?: boolean;
    status: string;
    price_range?: string;
    response_time?: string;
    languages?: string[];
    certifications?: string[];
    last_active?: string;
    account_type?: 'individual' | 'business';
    business_license?: string;
    service_radius_km?: number;
    service_postal_codes?: string[];
    location_postal_code?: string;
    location_city?: string;
    location_country?: string;
  }): Promise<any> {
    try {
      logger.debug('🔄 Creating stylist profile:', stylistData);
      logger.debug('   Status being set to:', stylistData.status);
      logger.debug('   Clerk User ID:', stylistData.clerk_user_id);
      logger.debug('   Business Name:', stylistData.business_name);
      
      // Try SDK call first
      try {
        const response = await directus.request(createItem('stylist_profiles', stylistData));
        logger.debug('✅ Stylist profile created via SDK:', response);
        logger.debug('   Created Stylist ID:', response?.id);
        logger.debug('   Created Stylist Status:', response?.status);
        logger.debug('   Created Stylist Name:', response?.business_name || response?.stylist_name);
        
        // Verify it was created correctly
        if (response) {
          setTimeout(async () => {
            try {
              const verifyResponse = await directus.request(readItems('stylist_profiles', {
                filter: { id: { _eq: response.id } },
                fields: ['id', 'business_name', 'stylist_name', 'status', 'clerk_user_id']
              }));
              if (verifyResponse && verifyResponse.length > 0) {
                const verified = verifyResponse[0];
                logger.info('🔍 Verified created stylist:', {
                  id: verified.id,
                  name: verified.business_name || verified.stylist_name,
                  status: verified.status,
                  clerk_user_id: verified.clerk_user_id
                });
                if (verified.status !== 'published') {
                  logger.error('❌ ERROR: Stylist created with wrong status!', {
                    expected: 'published',
                    actual: verified.status,
                    id: verified.id
                  });
                }
              }
            } catch (verifyError) {
              logger.error('❌ Failed to verify created stylist:', verifyError);
            }
          }, 1000);
        }
        
        return response;
      } catch (sdkError: any) {
        logger.warn('⚠️ SDK call failed, trying direct API call:', sdkError?.message);
        
        // Fallback to direct API call
        const directResponse = await fetch(`${getDirectusUrl()}/items/stylist_profiles`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(stylistData)
        });
        
        if (!directResponse.ok) {
          const errorData = await directResponse.json().catch(() => ({}));
          const error = new Error(`Direct API call failed: ${directResponse.status} ${directResponse.statusText}`);
          (error as any).response = {
            status: directResponse.status,
            data: errorData
          };
          throw error;
        }
        
        const directData = await directResponse.json();
        logger.debug('✅ Stylist profile created via direct API:', directData);
        return directData.data || directData;
      }
    } catch (error: any) {
      // Check if it's a 403 permission error first
      if (error?.response?.status === 403) {
        logger.warn('⚠️ Permission denied: API token lacks create permissions for stylist_profiles');
        logger.warn('⚠️ This is likely a backend configuration issue');
        logger.warn('⚠️ User can still proceed with authentication');
        
        // Return a mock response to allow the flow to continue
        return {
          ...stylistData,
          id: Date.now(), // Generate a temporary ID
          created_via_fallback: true
        };
      }
      
      // Check if it's a 400 bad request error
      if (error?.response?.status === 400) {
        logger.warn('⚠️ Bad Request: Invalid data sent to stylist_profiles');
        logger.warn('⚠️ Data being sent:', stylistData);
        logger.warn('⚠️ Error details:', error?.response?.data);
        logger.warn('⚠️ This might be due to missing required fields or invalid field values');
        
        // Return a mock response to allow the flow to continue
        return {
          ...stylistData,
          id: Date.now(), // Generate a temporary ID
          created_via_fallback: true
        };
      }
      
      // Log other errors
      logger.error('❌ Failed to create stylist profile:', error);
      logger.error('❌ Error response:', error?.response?.data);
      throw error;
    }
  },

  async createClientProfile(clientData: {
    clerk_user_id: string;
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    hair_type?: string;
    hair_concerns?: string;
    favorite_styles?: string;
    preferences: any;
  }): Promise<any> {
    try {
      logger.debug('🔄 Creating client profile:', clientData);
      const response = await directus.request(createItem('client_profiles', clientData));
      logger.debug('✅ Client profile created:', response);
      return response;
    } catch (error: any) {
      // Check if it's a 403 permission error first
      if (error?.response?.status === 403) {
        logger.warn('⚠️ Permission denied: API token lacks create permissions for client_profiles');
        logger.warn('⚠️ This is likely a backend configuration issue');
        logger.warn('⚠️ User can still proceed with authentication');
        
        // Return a mock response to allow the flow to continue
        return {
          ...clientData,
          id: Date.now(), // Generate a temporary ID
          created_via_fallback: true
        };
      }
      
      // Log other errors
      logger.error('❌ Failed to create client profile:', error);
      throw error;
    }
  },

  async uploadCoverImage(stylistId: number, imageFile: File): Promise<any> {
    try {
      logger.debug('📤 Uploading cover image for stylist:', stylistId);
      const formData = new FormData();
      formData.append('file', imageFile);
      
      const response = await fetch(`${getDirectusUrl()}/files`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Failed to upload cover image: ${response.statusText}`);
      }

      const fileData = await response.json();
      logger.debug('✅ Cover image uploaded:', fileData.data.id);

      // Update stylist profile with cover image
      await directus.request(updateItem('stylist_profiles', stylistId, {
        cover_image: fileData.data.id
      }));

      return fileData.data;
    } catch (error) {
      logger.error('❌ Failed to upload cover image:', error);
      throw error;
    }
  },

  async uploadMultiplePortfolioImages(stylistId: number, imageFiles: File[]): Promise<any[]> {
    try {
      logger.debug('📤 Uploading portfolio images for stylist:', stylistId);
      const uploadedFiles = [];

      for (const imageFile of imageFiles) {
        const formData = new FormData();
        formData.append('file', imageFile);
        
        const response = await fetch(`${getDirectusUrl()}/files`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Failed to upload portfolio image: ${response.statusText}`);
        }

        const fileData = await response.json();
        uploadedFiles.push(fileData.data.id);
        logger.debug('✅ Portfolio image uploaded:', fileData.data.id);
      }

      // Link portfolio images through junction table
      for (const fileId of uploadedFiles) {
        await directus.request(createItem('stylist_profiles_files', {
          stylist_profiles_id: parseInt(stylistId.toString()),
          directus_files_id: fileId
        }));
        logger.debug('✅ Portfolio image linked to stylist:', fileId, 'with stylist ID:', parseInt(stylistId.toString()));
      }

      return uploadedFiles;
    } catch (error) {
      logger.error('❌ Failed to upload portfolio images:', error);
      throw error;
    }
  },

  async updateStylistCoverImageById(stylistId: number, imageId: string): Promise<void> {
    try {
      if (!imageId || imageId.trim() === '') {
        throw new Error('Invalid image ID: imageId is empty or null');
      }
      
      logger.debug('📤 Updating stylist cover image with ID:', { stylistId, imageId });
      
      // Update stylist profile with cover image ID
      await directus.request(updateItem('stylist_profiles', stylistId, {
        cover_image: imageId
      }));
      
      logger.debug('✅ Cover image updated successfully:', imageId);
    } catch (error: any) {
      logger.error('❌ Failed to update cover image:', {
        stylistId,
        imageId,
        error: error?.message || error,
        errorDetails: error
      });
      throw error;
    }
  },

  async linkPortfolioImagesByIds(stylistId: number, imageIds: string[]): Promise<void> {
    try {
      if (!imageIds || imageIds.length === 0) {
        logger.warn('⚠️ No portfolio image IDs provided, skipping linking');
        return;
      }
      
      // Filter out invalid IDs
      const validImageIds = imageIds.filter(id => id && id.trim() !== '');
      if (validImageIds.length === 0) {
        logger.warn('⚠️ No valid portfolio image IDs provided, skipping linking');
        return;
      }
      
      if (validImageIds.length < imageIds.length) {
        logger.warn('⚠️ Some invalid portfolio image IDs were filtered out:', {
          provided: imageIds.length,
          valid: validImageIds.length
        });
      }
      
      logger.debug('📤 Linking portfolio images with IDs:', { stylistId, imageIds: validImageIds });
      
      let successCount = 0;
      let skipCount = 0;
      let errorCount = 0;
      
      // Link portfolio images through junction table
      for (const fileId of validImageIds) {
        try {
          if (!fileId || fileId.trim() === '') {
            logger.warn('⚠️ Skipping empty or invalid file ID');
            skipCount++;
            continue;
          }
          
          await directus.request(createItem('stylist_profiles_files', {
            stylist_profiles_id: parseInt(stylistId.toString()),
            directus_files_id: fileId
          }));
          logger.debug('✅ Portfolio image linked to stylist:', fileId, 'with stylist ID:', parseInt(stylistId.toString()));
          successCount++;
        } catch (error: any) {
          // If the record already exists, that's okay - just log and continue
          if (error?.message?.includes('already exists') || 
              error?.errors?.[0]?.extensions?.code === 'RECORD_NOT_UNIQUE' ||
              error?.extensions?.code === 'RECORD_NOT_UNIQUE') {
            logger.debug('⚠️ Portfolio image already linked, skipping:', fileId);
            skipCount++;
          } else {
            logger.error('❌ Failed to link portfolio image:', {
              fileId,
              stylistId,
              error: error?.message || error,
              errorDetails: error
            });
            errorCount++;
            // Continue with other images even if one fails
          }
        }
      }
      
      logger.debug('✅ Portfolio images linking complete:', {
        total: validImageIds.length,
        success: successCount,
        skipped: skipCount,
        errors: errorCount
      });
      
      // If all images failed to link, throw an error
      if (successCount === 0 && errorCount > 0) {
        throw new Error(`Failed to link any portfolio images: ${errorCount} error(s)`);
      }
      
      // If some images failed, log a warning but don't throw
      if (errorCount > 0) {
        logger.warn('⚠️ Some portfolio images failed to link:', {
          failed: errorCount,
          succeeded: successCount
        });
      }
    } catch (error) {
      logger.error('❌ Failed to link portfolio images:', {
        stylistId,
        imageIds,
        error: error instanceof Error ? error.message : error
      });
      throw error;
    }
  },

  async getStylists(): Promise<StylistWithProfileData[]> {
    try {
      logger.debug('🔍 Fetching stylists...');
      const response = await directus.request(readItems('stylist_profiles', {
        filter: { status: { _eq: 'published' } }, // Only fetch published stylists
        fields: ['*', 'cover_image.id', 'cover_image.filename_download', 'cover_image.type', 'portfolio.id', 'portfolio.directus_files_id.id', 'portfolio.directus_files_id.filename_download', 'portfolio.directus_files_id.type', 'services.services_id.*']
      }));
      const stylists = response || [];
      if (stylists.length === 0) return [];

      // Helper function to fetch portfolio from junction table when portfolio is just IDs
      const fetchPortfolioFromJunction = async (stylistId: number): Promise<any[]> => {
        try {
          const junctionResponse = await directus.request(readItems('stylist_profiles_files', {
            filter: { stylist_profiles_id: { _eq: stylistId } },
            fields: ['id', 'directus_files_id.id', 'directus_files_id.filename_download', 'directus_files_id.type']
          }));
          
          if (!junctionResponse || !Array.isArray(junctionResponse)) {
            return [];
          }
          
          return junctionResponse.map((item: any) => {
            const fileId = item.directus_files_id?.id || item.directus_files_id;
            if (!fileId) return null;
            return {
              id: item.id,
              directus_files_id: fileId,
              url: `${getDirectusUrl()}/assets/${fileId}?access_token=${DIRECTUS_TOKEN}`
            };
          }).filter(Boolean);
        } catch (error) {
          logger.error('❌ Failed to fetch portfolio from junction table:', error);
          return [];
        }
      };
      
      const result = await Promise.all(stylists.map(async (stylist: any) => {
        // Handle portfolio - it might be IDs, objects, or expanded relationships
        let portfolio: any[] = [];
        if (stylist.portfolio && Array.isArray(stylist.portfolio)) {
          const firstItem = stylist.portfolio[0];
          // Check if portfolio is just IDs (numbers) - need to query junction table
          if (stylist.portfolio.length > 0 && typeof firstItem === 'number') {
            logger.debug('🔍 Portfolio is junction record IDs, fetching from junction table...', {
              stylistId: stylist.id,
              portfolioIds: stylist.portfolio
            });
            portfolio = await fetchPortfolioFromJunction(stylist.id);
          } else {
            // Portfolio items are objects - extract file IDs
            portfolio = stylist.portfolio.map((img: any) => {
              // Extract the file ID
              const fileId = img.directus_files_id?.id || img.directus_files_id;
              if (!fileId) {
                logger.warn('⚠️ Portfolio item has no file ID:', img);
                return null;
              }
              return {
                id: img.id,
                directus_files_id: fileId,
                url: `${getDirectusUrl()}/assets/${fileId}?access_token=${DIRECTUS_TOKEN}`
              };
            }).filter(Boolean);
          }
        }
        
        return {
          stylist: {
            ...stylist,
            portfolio,
            services: stylist.services
              ?.map((s: any) => s.services_id)
              .filter((s: any) => s !== null && s !== undefined) || [],
          },
          profile: {
            id: stylist.clerk_user_id,
            first_name: stylist.first_name || '',
            last_name: stylist.last_name || '',
            phone_number: stylist.phone_number || '',
            bio: stylist.bio || '',
            email: stylist.clerk_user_id, // We'll use clerk_user_id as email fallback
            date_created: stylist.date_created || new Date().toISOString(),
            date_updated: stylist.date_updated || new Date().toISOString(),
          },
        };
      }));

      logger.debug('✅ Fetched stylists with profiles, portfolio, and services:', result.length);
      return result;
    } catch (error) {
      logger.error('❌ Failed to fetch stylists:', error);
      return [];
    }
  },

  async getStylistById(stylistId: string): Promise<StylistWithProfileData | null> {
    try {
      logger.debug('🔍 Fetching stylist by ID...', { stylistId });

      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['*', 'cover_image.id', 'cover_image.filename_download', 'cover_image.type', 'portfolio.id', 'portfolio.directus_files_id.id', 'portfolio.directus_files_id.filename_download', 'portfolio.directus_files_id.type', 'services.services_id.*']
      }));

      const stylistProfile = response[0];
      if (!stylistProfile) {
        logger.debug('📭 No stylist found with that ID');
        return null;
      }

      // Debug cover image data
      logger.debug('🔍 getStylistById: Cover image data:', {
        cover_image: stylistProfile.cover_image,
        cover_image_type: typeof stylistProfile.cover_image,
        cover_image_keys: stylistProfile.cover_image ? Object.keys(stylistProfile.cover_image) : 'N/A',
        cover_image_id: stylistProfile.cover_image?.id || stylistProfile.cover_image
      });
      
      // Handle portfolio - it might be IDs, objects, or expanded relationships
      let portfolio: any[] = [];
      if (stylistProfile.portfolio && Array.isArray(stylistProfile.portfolio)) {
        portfolio = stylistProfile.portfolio.map((img: any) => {
          // Check if it's just an ID (number) or an object
          if (typeof img === 'number') {
            // It's a junction record ID - return null for now
            logger.warn('⚠️ Portfolio item is just an ID (number), not expanded:', img);
            return null;
          }
          // It's an object - extract the file ID
          const fileId = img.directus_files_id?.id || img.directus_files_id;
          if (!fileId) {
            logger.warn('⚠️ Portfolio item has no file ID:', img);
            return null;
          }
          return {
            id: img.id,
            directus_files_id: fileId,
            url: `${getDirectusUrl()}/assets/${fileId}?access_token=${DIRECTUS_TOKEN}`
          };
        }).filter(Boolean);
      }
      
      logger.debug('🔍 getStylistById: Portfolio data:', {
        portfolio_length: portfolio.length,
        portfolio_items: portfolio
      });
      
      // Debug availability and social media data
      logger.debug('🔍 getStylistById: Availability data:', {
        availability: stylistProfile.availability,
        availability_type: typeof stylistProfile.availability
      });
      
      logger.debug('🔍 getStylistById: Social media data:', {
        social_instagram: stylistProfile.social_instagram,
        social_facebook: stylistProfile.social_facebook,
        social_website: stylistProfile.social_website,
        social_whatsapp: stylistProfile.social_whatsapp,
        social_links: stylistProfile.social_links
      });

      // In the new architecture, we don't need to check for user_id
      // The stylist profile contains all the necessary information
      const user = {
        id: stylistProfile.clerk_user_id,
        first_name: stylistProfile.first_name || '',
        last_name: stylistProfile.last_name || '',
        phone_number: stylistProfile.phone_number || '',
        bio: stylistProfile.bio || '',
        email: stylistProfile.clerk_user_id, // We'll use clerk_user_id as email fallback
        date_created: stylistProfile.date_created || new Date().toISOString(),
        date_updated: stylistProfile.date_updated || new Date().toISOString()
      };

      const result: StylistWithProfileData = {
        stylist: {
          ...stylistProfile,
          portfolio, // Use the processed portfolio array
          services: stylistProfile.services?.map((s: any) => s.services_id).filter((s: any) => s !== null) || []
        } as unknown as SimpleStylist,
        profile: user as SimpleProfile,
      };

      logger.debug('✅ Fetched single stylist with profile:', result);
      return result;
    } catch (error) {
      logger.error('❌ Failed to fetch stylist by ID:', error);
      return null;
    }
  },

  async getFeaturedStylists(limit: number = 6): Promise<StylistWithProfileData[]> {
    try {
      logger.debug('⭐ Fetching featured stylists...');

      // First try to get stylists with high ratings or is_featured (only published)
    let response;
    try {
      response = await directus.request(readItems('stylist_profiles', {
        filter: {
          _and: [
            { status: { _in: ['published', 'archived'] } },
            { ratings: { _gte: 4 } }
          ]
        },
        limit,
        fields: ['*', 'services.services_id.*']
      }));
      logger.debug('🔥 RAW FEATURED RESPONSE (Initial):', JSON.stringify(response, null, 2));
      if (response && response.length > 0) {
        logger.debug('✅ Featured stylists found:', response.length);
      } else {
        logger.warn('⚠️ No featured stylists found in initial fetch');
      }
    } catch (err) {
      logger.warn('⚠️ Failed to fetch high-rated stylists, trying fallback...', err);
    }
    
    let stylists = response || [];

    // If no high-rated stylists (or request failed), get any published stylists as fallback
    if (stylists.length === 0) {
      logger.debug('📭 No high-rated stylists found (or fetch failed), fetching any published stylists...');
      try {
        response = await directus.request(readItems('stylist_profiles', {
          filter: { status: { _in: ['published', 'archived'] } },
          limit,
          sort: ['-date_created'],
          fields: ['*', 'services.services_id.*']
        }));
        logger.debug('🔥 RAW FEATURED RESPONSE (Fallback):', JSON.stringify(response, null, 2));
        stylists = response || [];
      } catch (fallbackErr) {
        logger.error('❌ Fallback fetch also failed:', fallbackErr);
        stylists = [];
      }
    }

      if (stylists.length === 0) {
        logger.debug('📭 No stylists found in database');
        return [];
      }

      const featuredStylists: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          // In the new architecture, we don't need to fetch user_profiles
          // The stylist profile contains all the necessary information
          featuredStylists.push({
            stylist: stylist as unknown as SimpleStylist,
            profile: {
              id: stylist.clerk_user_id,
              first_name: stylist.first_name || '',
              last_name: stylist.last_name || '',
              phone_number: stylist.phone_number || '',
              bio: stylist.bio || '',
              email: stylist.clerk_user_id, // We'll use clerk_user_id as email fallback
              date_created: stylist.date_created || new Date().toISOString(),
              date_updated: stylist.date_updated || new Date().toISOString()
            } as SimpleProfile
          });
        } catch (error) {
          logger.warn(`Failed to process featured stylist ${stylist.clerk_user_id}:`, error);
        }
      }

    logger.debug('✅ Featured stylists with profiles:', featuredStylists.length);
      return featuredStylists;
    } catch (error: any) {
      logger.error('❌ Failed to fetch featured stylists:', {
        message: error?.message || 'Unknown error',
        code: error?.code,
        errors: error?.errors,
        stack: error?.stack,
        raw: error
      });
      return [];
    }
  },

  async searchStylists(filters: {
    query?: string;
    location?: string;
    services?: string[];
    priceRange?: [number, number];
    sortBy?: string;
    limit?: number;
  } = {}): Promise<StylistWithProfileData[]> {
    try {
      logger.debug('🔍 Searching stylists with filters:', filters);

      // Build filter conditions
      const conditions: any[] = [
        { status: { _eq: 'published' } }
      ];
      
      if (filters.query) {
        conditions.push({
          _or: [
            { business_name: { _icontains: filters.query } },
            { bio: { _icontains: filters.query } },
            { headline: { _icontains: filters.query } },
            { first_name: { _icontains: filters.query } },
            { last_name: { _icontains: filters.query } },
            {
              services: {
                services_id: {
                  _or: [
                    { name: { _icontains: filters.query } },
                    { description: { _icontains: filters.query } }
                  ]
                }
              }
            }
          ]
        });
      }

      if (filters.location) {
        conditions.push({
          _or: [
            { business_address: { _icontains: filters.location } },
            { location_city: { _icontains: filters.location } },
            { location_country: { _icontains: filters.location } },
            { location_postal_code: { _icontains: filters.location } }
          ]
        });
      }



      /*
      if (filters.priceRange) {
        conditions.push({
          services: {
            services_id: {
              price: {
                _gte: filters.priceRange[0],
                _lte: filters.priceRange[1]
              }
            }
          }
        });
      }
      */

      // Combine all conditions with _and
      const filter: any = conditions.length > 1 
        ? { _and: conditions }
        : conditions[0];

      const limit = filters.limit || 20;
      
      // Debug: Log the filter being used
      logger.debug('🔍 Stylist search filter:', JSON.stringify(filter, null, 2));
      logger.debug('🔍 Directus URL:', getDirectusUrl());
      logger.debug('🔍 Directus Token present:', !!DIRECTUS_TOKEN);
      logger.debug('🔍 Query limit:', limit);
      
      const queryParams = {
        filter,
        limit,
        fields: ['*', 'services.services_id.*']
      };
      
      logger.debug('🔍 Full Directus query:', JSON.stringify(queryParams, null, 2));
      
      let response;
      try {
        response = await directus.request(readItems('stylist_profiles', queryParams));
        logger.debug('🔥 RAW API RESPONSE:', JSON.stringify(response, null, 2));
        logger.debug('✅ Directus query successful, response type:', typeof response);
        logger.debug('✅ Directus response is array:', Array.isArray(response));
      } catch (queryError: any) {
        const errorStatus = queryError.response?.status || queryError.status || 'unknown';
        const errorMessage = queryError.message || 'Unknown error';
        const errorData = queryError.response?.data || queryError.data || {};
        
        logger.error('❌ Directus query failed:', {
          status: errorStatus,
          error: errorMessage,
          url: getDirectusUrl(),
          tokenPresent: !!DIRECTUS_TOKEN,
          tokenPreview: DIRECTUS_TOKEN ? `${DIRECTUS_TOKEN.substring(0, 10)}...` : 'MISSING',
          response: errorData,
          stack: queryError.stack
        });
        
        // Special handling for 403 Forbidden
        if (errorStatus === 403 || errorStatus === '403') {
          logger.error('🚨 403 FORBIDDEN ERROR - This is why no stylists are showing!');
          logger.error('💡 Possible causes:');
          logger.error('   1. Directus token lacks READ permissions for stylist_profiles collection');
          logger.error('   2. URL is incorrect (should be https://api.strandlyeu.com, not localhost:8083/api)');
          logger.error('   3. Token is invalid or expired');
          logger.error(`   Current URL: ${getDirectusUrl()}`);
          logger.error(`   Current Token: ${DIRECTUS_TOKEN ? 'Present' : 'MISSING'}`);
          logger.error('💡 Solution: Using direct API URL instead of proxy for localhost');
          
          // Try again with direct API URL if we were using proxy
          if (getDirectusUrl().includes('localhost')) {
            logger.warn('⚠️ Retrying with direct API URL...');
            // Re-initialize directus client with direct URL
            const directUrl = 'https://api.strandlyeu.com';
            const directClient = createDirectus(directUrl)
              .with(rest())
              .with(staticToken(DIRECTUS_TOKEN));
            
            try {
              const retryResponse = await directClient.request(readItems('stylist_profiles', queryParams));
              logger.success('✅ Direct API request successful! Proxy was the issue.');
              response = retryResponse;
            } catch (retryError: any) {
              logger.error('❌ Direct API request also failed:', retryError.message);
              throw queryError; // Throw original error
            }
          } else {
            throw queryError;
          }
        } else {
          throw queryError;
        }
      }
      
      const stylists = response || [];
      logger.debug('📦 Stylists array length:', stylists.length);

      // Debug: Check all stylists and their statuses
      logger.debug(`📊 Found ${stylists.length} stylists in database`);
      if (stylists.length > 0) {
        logger.debug('🔍 First stylist sample:', JSON.stringify(stylists[0], null, 2));
      }
      stylists.forEach((stylist: any, index: number) => {
        logger.debug(`   Stylist ${index + 1}: ${stylist.business_name || stylist.first_name || 'Unnamed'} (ID: ${stylist.id}, Status: ${stylist.status})`);
      });

      if (stylists.length === 0) {
        logger.debug('📭 No published stylists found in database');
        
        // Debug: Check if there are any stylists at all (regardless of status)
        try {
          const allStylists = await directus.request(readItems('stylist_profiles', {
            limit: 20,
            sort: ['-date_created'],
            fields: ['id', 'business_name', 'first_name', 'last_name', 'status', 'date_created', 'clerk_user_id']
          }));
          logger.debug(`📊 Total stylists in database (any status): ${allStylists?.length || 0}`);
          if (allStylists && allStylists.length > 0) {
            logger.warn('⚠️ Stylists exist but have non-published status:');
            allStylists.forEach((s: any) => {
              logger.warn(`   - ${s.business_name || s.first_name || 'Unnamed'} (ID: ${s.id}, Status: ${s.status}, Created: ${s.date_created || 'unknown'})`);
            });
            logger.warn('💡 To fix: Go to Directus Admin → stylist_profiles → Edit stylist → Change status to "published"');
          } else {
            logger.warn('⚠️ No stylists found in database at all. Check if stylist creation succeeded.');
          }
        } catch (debugError: any) {
          const debugErrorStatus = debugError.response?.status || debugError.status || 'unknown';
          logger.error('❌ Could not check all stylists:', {
            status: debugErrorStatus,
            error: debugError.message || 'Unknown error',
            url: getDirectusUrl(),
            tokenPresent: !!DIRECTUS_TOKEN,
            response: debugError.response?.data || debugError.data
          });
          
          if (debugErrorStatus === 403) {
            logger.error('🚨 403 FORBIDDEN - This is why no stylists are showing!');
            logger.error('💡 The Directus token lacks READ permissions or the URL is incorrect.');
          }
        }
        
        return [];
      }

      const searchResults: StylistWithProfile[] = [];

      for (const stylist of stylists) {
        try {
          // In the new architecture, we don't need to fetch user_profiles
          // The stylist profile contains all the necessary information
          searchResults.push({
            stylist: {
              ...stylist,
              services: stylist.services?.map((s: any) => s.services_id).filter((s: any) => s !== null && s !== undefined) || []
            } as unknown as SimpleStylist,
            profile: {
              id: stylist.clerk_user_id,
              first_name: stylist.first_name || '',
              last_name: stylist.last_name || '',
              phone_number: stylist.phone_number || '',
              bio: stylist.bio || '',
              email: stylist.clerk_user_id, // We'll use clerk_user_id as email fallback
              date_created: stylist.date_created || new Date().toISOString(),
              date_updated: stylist.date_updated || new Date().toISOString()
            } as SimpleProfile
          });
        } catch (error) {
          logger.warn(`Failed to process search result ${stylist.clerk_user_id}:`, error);
        }
      }

      logger.debug('✅ Search results with profiles:', searchResults.length);
      return searchResults;
    } catch (error) {
      logger.error('❌ Failed to search stylists:', error);
      return [];
    }
  },

  async getReviewsForStylist(stylistId: string): Promise<any[]> {
    try {
      logger.debug('📝 Fetching reviews for stylist...', { stylistId });
      const response = await directus.request(readItems('reviews', {
        filter: { stylist: { _eq: stylistId } }
      }));
      logger.debug('✅ Fetched reviews:', response.length);
      return response || [];
    } catch (error) {
      logger.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  async getServices(stylistId: number): Promise<SimpleService[]> {
    try {
      logger.debug('🔍 Fetching services for stylist...', { stylistId });
      
      // First try to get services via the junction table
      try {
        const junctionResponse = await directus.request(readItems('stylist_profiles_services', {
          filter: { stylist_profiles_id: { _eq: stylistId } },
          fields: ['services_id.*']
        }));
        const services = junctionResponse
          ?.map((j: any) => j.services_id)
          .filter((service: any) => service != null) || [];
        logger.debug('✅ Fetched services via junction table:', services.length);
        return services;
      } catch (junctionError) {
        logger.warn('⚠️ Junction table query failed, trying direct relation:', junctionError);
        
        // Fallback to direct relation query
        const response = await directus.request(readItems('stylist_profiles', {
          filter: { id: { _eq: stylistId } },
          fields: ['services.services_id.*']
        }));
        const services = response[0]?.services
          ?.map((s: any) => s.services_id)
          .filter((service: any) => service != null) || [];
        logger.debug('✅ Fetched services via direct relation:', services.length);
        return services;
      }
    } catch (error) {
      logger.error('❌ Failed to fetch services:', error);
      return [];
    }
  },

  async createService(serviceData: any): Promise<any> {
    try {
      logger.debug('🔧 Creating service...', { name: serviceData.name });
      const response = await directus.request(createItem('services', serviceData));
      logger.debug('✅ Service created:', response);
      return response;
    } catch (error) {
      logger.error('❌ Failed to create service:', error);
      return null;
    }
  },

  async deleteService(serviceId: number): Promise<boolean> {
    try {
      logger.debug('🗑️ Deleting service...', { serviceId });
      await directus.request(deleteItem('services', serviceId));
      logger.debug('✅ Service deleted');
      return true;
    } catch (error) {
      logger.error('❌ Failed to delete service:', error);
      return false;
    }
  },

  async updateService(serviceId: number, serviceData: any): Promise<any> {
    try {
      logger.debug('🔧 Updating service...', { serviceId });
      const response = await directus.request(updateItem('services', serviceId, serviceData));
      logger.debug('✅ Service updated:', response);
      return response;
    } catch (error) {
      logger.error('❌ Failed to update service:', error);
      return null;
    }
  },

  async linkServiceToStylist(stylistId: number, serviceId: number): Promise<any> {
    try {
      logger.debug('🔗 Linking service to stylist...', { stylistId, serviceId });
      
      // First check if the link already exists
      const existingLinks = await directus.request(readItems('stylist_profiles_services', {
        filter: {
          stylist_profiles_id: { _eq: stylistId },
          services_id: { _eq: serviceId }
        }
      }));
      
      if (existingLinks && existingLinks.length > 0) {
        logger.debug('✅ Service already linked to stylist');
        return existingLinks[0];
      }
      
      // Create the link
      const response = await directus.request(createItem('stylist_profiles_services', {
        stylist_profiles_id: stylistId,
        services_id: serviceId
      }));
      logger.debug('✅ Service linked to stylist:', response);
      return response;
    } catch (error) {
      logger.error('❌ Failed to link service to stylist:', error);
      logger.error('Error details:', error);
      return null;
    }
  },

  async unlinkServiceFromStylist(junctionId: number): Promise<void> {
    try {
      logger.debug('🔓 Unlinking service from stylist...', { junctionId });
      await directus.request(deleteItem('stylist_profiles_services', junctionId));
      logger.debug('✅ Service unlinked from stylist');
    } catch (error) {
      logger.error('❌ Failed to unlink service from stylist:', error);
    }
  },

  async getStylistServiceJunctions(stylistId: number): Promise<any[]> {
    try {
      logger.debug('🔍 Fetching stylist service junctions...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles_services', {
        filter: { stylist_profiles_id: { _eq: stylistId } }
      }));
      logger.debug('✅ Fetched service junctions:', response.length);
      return response || [];
    } catch (error) {
      logger.error('❌ Failed to fetch service junctions:', error);
      return [];
    }
  },

  async getStylistBookings(stylistId: number): Promise<any[]> {
    try {
      logger.debug('📅 Fetching bookings for stylist...', { stylistId });
      const response = await directus.request(readItems('bookings', {
        filter: { stylist_id: { _eq: stylistId } },
        fields: ['*', 'client_id.*', 'service_id.*'],
        sort: ['-date_created']
      }));
      logger.debug('✅ Fetched bookings:', response.length);
      return response || [];
    } catch (error) {
      logger.error('❌ Failed to fetch bookings:', error);
      return [];
    }
  },

  async updateBookingStatus(bookingId: string, status: string): Promise<any> {
    try {
      logger.debug('🔄 Updating booking status...', { bookingId, status });
      const response = await directus.request(updateItem('bookings', bookingId, { status }));
      logger.debug('✅ Booking status updated');
      return response;
    } catch (error) {
      logger.error('❌ Failed to update booking status:', error);
      throw error;
    }
  },

  async getStylistReviews(stylistId: number): Promise<any[]> {
    try {
      logger.debug('⭐ Fetching reviews for stylist...', { stylistId });
      const response = await directus.request(readItems('reviews', {
        filter: { stylist_id: { _eq: stylistId } },
        fields: ['*', 'client_id.*', 'booking_id.*'],
        sort: ['-date_created']
      }));
      logger.debug('✅ Fetched reviews:', response.length);
      return response || [];
    } catch (error) {
      logger.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  async addReviewResponse(reviewId: string, response: string): Promise<any> {
    try {
      logger.debug('💬 Adding review response...', { reviewId });
      const result = await directus.request(updateItem('reviews', reviewId, {
        stylist_response: response,
        response_date: new Date().toISOString()
      }));
      logger.debug('✅ Review response added');
      return result;
    } catch (error) {
      logger.error('❌ Failed to add review response:', error);
      throw error;
    }
  },

  async flagReview(reviewId: string): Promise<any> {
    try {
      logger.debug('🚩 Flagging review...', { reviewId });
      const result = await directus.request(updateItem('reviews', reviewId, {
        status: 'flagged',
        flagged_date: new Date().toISOString()
      }));
      logger.debug('✅ Review flagged');
      return result;
    } catch (error) {
      logger.error('❌ Failed to flag review:', error);
      throw error;
    }
  },

  async updateStylistProfile(stylistId: number, profileData: any): Promise<any> {
    try {
      logger.debug('👤 Updating stylist profile...', { stylistId, profileData });
      const result = await directus.request(updateItem('stylist_profiles', stylistId, profileData));
      logger.debug('✅ Stylist profile updated');
      return result;
    } catch (error) {
      logger.error('❌ Failed to update stylist profile:', error);
      throw error;
    }
  },

  async updateUserProfile(profileId: string, profileData: any): Promise<any> {
    try {
      logger.debug('👤 Updating user profile...', { profileId, profileData });
      const result = await directus.request(updateItem('user_profiles', profileId, profileData));
      logger.debug('✅ User profile updated');
      return result;
    } catch (error) {
      logger.error('❌ Failed to update user profile:', error);
      throw error;
    }
  },

  async getPortfolioImages(stylistId: string): Promise<SimplePortfolioImage[]> {
    try {
      logger.debug('🖼️ Fetching portfolio images for stylist...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['portfolio.*', 'portfolio.directus_files_id.id']
      }));
      const { getDirectusAssetUrl } = await import('@/lib/directus-blog');
      const images = response[0].portfolio.map((img: any) => ({
        id: img.id, // This is the junction record ID
        directus_files_id: img.directus_files_id.id,
        url: getDirectusAssetUrl(img.directus_files_id.id, { width: 800, quality: 80 }, { autoFormat: true, responsive: true })
      }));
      logger.debug('✅ Fetched portfolio images:', images.length);
      return images || [];
    } catch (error) {
      logger.error('❌ Failed to fetch portfolio images:', error);
      return [];
    }
  },

  async uploadPortfolioImage(stylistId: string, image: File): Promise<any> {
    try {
      logger.debug('📤 Uploading portfolio image...', { stylistId, imageName: image.name });
      const formData = new FormData();
      formData.append('file', image);

      const fileResponse = await fetch(`${getDirectusUrl()}/files`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        },
        body: formData,
      });

      if (!fileResponse.ok) {
        throw new Error('Failed to upload file');
      }

      const fileData = await fileResponse.json();

      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: {
          create: [
            {
              directus_files_id: fileData.data.id
            }
          ],
          update: [],
          delete: []
        }
      }));

      logger.debug('✅ Image uploaded and linked to stylist profile');
      return response;
    } catch (error) {
      logger.error('❌ Failed to upload portfolio image:', error);
      return null;
    }
  },

  async unlinkPortfolioImage(stylistId: string, portfolioImageId: number): Promise<void> {
    try {
      logger.debug('🗑️ Unlinking portfolio image...', { stylistId, portfolioImageId });
      await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: {
          delete: [portfolioImageId]
        }
      }));
      logger.debug('✅ Portfolio image unlinked');
    } catch (error) {
      logger.error('❌ Failed to unlink portfolio image:', error);
    }
  },

  async updateBusinessHours(stylistId: string, businessHours: SimpleBusinessHours): Promise<any> {
    try {
      logger.debug('🏢 Updating business hours for stylist...', { stylistId });
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        availability: businessHours
      }));
      logger.debug('✅ Business hours updated');
      return response;
    } catch (error) {
      logger.error('❌ Failed to update business hours:', error);
      return null;
    }
  },



  // Create or get client profile
  async createOrGetClientProfile(clientData: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    user_type: 'client';
    status: string;
  }) {
    try {
      logger.debug('🔍 Creating or getting client profile:', clientData.id);
      
      // First try to get existing client profile
      const existingClientProfiles = await directus.request(readItems('client_profiles', {
        filter: { clerk_user_id: { _eq: clientData.id } },
        limit: 1
      }));

      if (existingClientProfiles.length > 0) {
        logger.debug('✅ Found existing client profile');
        return existingClientProfiles[0];
      }

      // Validate required fields before creating
      if (!clientData.id || !clientData.email) {
        logger.warn('⚠️ Missing required fields for client profile creation');
        return null;
      }

      // Create new client profile directly (no need for user_profiles in new architecture)
      const clientProfile = await directus.request(createItem('client_profiles', {
        clerk_user_id: clientData.id,
        first_name: clientData.first_name || '',
        last_name: clientData.last_name || '',
        phone_number: '', // Will be filled later if provided
        hair_type: '', // Will be filled later if provided
        hair_concerns: '', // Will be filled later if provided
        favorite_styles: '', // Will be filled later if provided
        preferences: {
          first_name: clientData.first_name || '',
          last_name: clientData.last_name || '',
          email: clientData.email,
          user_type: clientData.user_type
        },
        status: 'published', // Set to published by default
        booking_history: []
      }));

      logger.debug('✅ Created new client profile');
      return clientProfile;
    } catch (error: any) {
      // Check if it's a 400 validation error
      if (error?.response?.status === 400) {
        logger.warn('⚠️ Validation error: Invalid data for client profile creation');
        logger.warn('⚠️ This might be due to missing required fields or invalid data format');
        logger.warn('⚠️ Client can still proceed with authentication');
        return null;
      }
      
      // Check if it's a 403 permission error
      if (error?.response?.status === 403) {
        logger.warn('⚠️ Permission denied: API token lacks create permissions for client_profiles');
        logger.warn('⚠️ This is likely a backend configuration issue');
        logger.warn('⚠️ Client can still proceed with authentication');
        return null;
      }
      
      // Log other errors
      logger.error('❌ Failed to create/get client profile:', error);
      return null;
    }
  },

  // Create user profile (for stylists)

  async updateStylistLocation(stylistId: string, location: any): Promise<any> {
    try {
      logger.debug('🔄 Updating stylist location:', stylistId);
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        location_latitude: location.latitude,
        location_longitude: location.longitude,
        business_address: location.address
      }));
      logger.debug('✅ Stylist location updated:', response);
      return response;
    } catch (error) {
      logger.error('❌ Failed to update stylist location:', error);
      throw error;
    }
  },

  // Service management methods
  async getServiceById(serviceId: number): Promise<any> {
    try {
      const response = await directus.request(readItem('services', serviceId));
      return response;
    } catch (error) {
      logger.error('❌ Failed to get service by ID:', error);
      return null;
    }
  },

  async getAllServices(): Promise<any[]> {
    try {
      const response = await directus.request(readItems('services', {
        filter: { is_active: { _eq: true } },
        sort: ['name']
      }));
      return response;
    } catch (error) {
      logger.error('❌ Failed to get all services:', error);
      return [];
    }
  },

  // Junction table methods
  async getJunctionEntries(stylistId: number, serviceId: number): Promise<any[]> {
    try {
      const response = await directus.request(readItems('stylist_profiles_services', {
        filter: {
          stylist_profiles_id: { _eq: stylistId },
          services_id: { _eq: serviceId }
        }
      }));
      return response;
    } catch (error) {
      logger.error('❌ Failed to get junction entries:', error);
      return [];
    }
  },

  async getStylistJunctionEntries(stylistId: number): Promise<any[]> {
    try {
      const response = await directus.request(readItems('stylist_profiles_services', {
        filter: { stylist_profiles_id: { _eq: stylistId } },
        sort: ['-date_created']
      }));
      return response;
    } catch (error) {
      logger.error('❌ Failed to get stylist junction entries:', error);
      return [];
    }
  },

  async getServiceJunctionEntries(serviceId: number): Promise<any[]> {
    try {
      const response = await directus.request(readItems('stylist_profiles_services', {
        filter: { services_id: { _eq: serviceId } }
      }));
      return response;
    } catch (error) {
      logger.error('❌ Failed to get service junction entries:', error);
      return [];
    }
  },

  async deleteJunctionEntry(junctionId: number): Promise<boolean> {
    try {
      await directus.request(deleteItem('stylist_profiles_services', junctionId));
      logger.debug('✅ Junction entry deleted:', junctionId);
      return true;
    } catch (error) {
      logger.error('❌ Failed to delete junction entry:', error);
      return false;
    }
  }
};