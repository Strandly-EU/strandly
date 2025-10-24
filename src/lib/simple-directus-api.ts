import { createDirectus, rest, createItem, readItem, readItems, updateItem, deleteItem, staticToken } from '@directus/sdk';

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
  
  console.log('🔍 getDirectusUrl - baseUrl:', baseUrl);
  console.log('🔍 getDirectusUrl - baseUrl type:', typeof baseUrl);
  console.log('🔍 getDirectusUrl - baseUrl length:', baseUrl?.length);
  console.log('🔍 getDirectusUrl - window.location:', typeof window !== 'undefined' ? window.location?.origin : 'undefined');
  
  // Early detection: if we're on a Strandly domain and baseUrl is /api, use direct API
  if (typeof window !== 'undefined' && window.location && 
      window.location.hostname.includes('strandlyeu.com') && 
      baseUrl === '/api') {
    console.log('🔍 getDirectusUrl - Early detection: Strandly domain with /api, using direct API');
    return 'https://api.strandlyeu.com';
  }
  
  // Check if baseUrl is valid and not empty
  if (!baseUrl || typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    console.error('❌ Invalid or empty DIRECTUS_URL:', baseUrl);
    console.log('🔍 getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }
  
  // Handle relative URLs in development (proxy setup)
  if (baseUrl.startsWith('/')) {
    // Check if we're in production and the relative URL would create an invalid endpoint
    if (typeof window !== 'undefined' && window.location) {
      const fullUrl = `${window.location.origin}${baseUrl}`;
      console.log('🔍 getDirectusUrl - constructed URL:', fullUrl);
      
      // If we're in production and the constructed URL would be invalid (like app.strandlyeu.com/api),
      // use the direct API URL instead
      if (window.location.hostname === 'app.strandlyeu.com' && baseUrl === '/api') {
        console.log('🔍 getDirectusUrl - Production detected, using direct API URL instead of proxy');
        return 'https://api.strandlyeu.com';
      }
      
      // Additional check: if the constructed URL would result in a 502 error, use direct API
      if (window.location.hostname.includes('strandlyeu.com') && baseUrl === '/api') {
        console.log('🔍 getDirectusUrl - Strandly domain detected, using direct API URL');
        return 'https://api.strandlyeu.com';
      }
      
      return fullUrl;
    }
    // Fallback for server-side rendering
    const fallbackUrl = `http://localhost:8083${baseUrl}`;
    console.log('🔍 getDirectusUrl - fallback URL:', fallbackUrl);
    return fallbackUrl;
  }
  
  // Validate the URL for absolute URLs
  try {
    const url = new URL(baseUrl);
    console.log('🔍 getDirectusUrl - valid absolute URL:', baseUrl);
    console.log('🔍 getDirectusUrl - URL protocol:', url.protocol);
    console.log('🔍 getDirectusUrl - URL hostname:', url.hostname);
    return baseUrl;
  } catch (error) {
    console.error('❌ Invalid DIRECTUS_URL:', baseUrl, error);
    console.error('❌ Error details:', error instanceof Error ? error.message : String(error));
    // Fallback to default production URL
    console.log('🔍 getDirectusUrl - using fallback URL: https://api.strandlyeu.com');
    return 'https://api.strandlyeu.com';
  }
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

console.log('🔍 Final DIRECTUS_URL:', DIRECTUS_URL);
console.log('🔍 Final DIRECTUS_TOKEN:', DIRECTUS_TOKEN ? 'Present' : 'Missing');

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Initialize Directus client with auth token
const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

export const simpleDirectusApi = {
  async readItems(collection: string, query: { filter: object }): Promise<any[]> {
    try {
      const response = await directus.request(readItems(collection, query));
      return response || [];
    } catch (error: any) {
      console.error(`❌ Failed to read items from ${collection}:`, error);
      
      // Check if it's a 403 permission error
      if (error?.response?.status === 403) {
        console.warn(`⚠️ Permission denied: API token lacks read permissions for ${collection}`);
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ Returning empty array to allow flow to continue');
        
        // Return empty array to allow the flow to continue
        return [];
      }
      
      // Re-throw the error to be handled by the calling function
      throw error;
    }
  },

  async getUserProfileByClerkId(clerkUserId: string): Promise<any> {
    try {
      console.log('🔍 Fetching user profile by Clerk ID:', clerkUserId);
      
      const response = await directus.request(readItems('user_profiles', {
        filter: { clerk_user_id: { _eq: clerkUserId } },
        limit: 1
      }));
      
      if (response && response.length > 0) {
        console.log('✅ Found user profile:', response[0]);
        return response[0];
      }
      
      console.log('❌ No user profile found for Clerk ID:', clerkUserId);
      return null;
    } catch (error: any) {
      console.error('❌ Failed to fetch user profile by Clerk ID:', error);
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
      console.log('🔄 Creating user profile:', userData);
      console.log('📋 Prepared profile data:', profileData);
      
      // Try SDK call first
      try {
        const response = await directus.request(createItem('user_profiles', profileData));
        console.log('✅ User profile created via SDK:', response);
        return response;
      } catch (sdkError: any) {
        console.warn('⚠️ SDK call failed, trying direct API call:', sdkError?.message);
        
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
        console.log('✅ User profile created via direct API:', directData);
        return directData.data || directData;
      }
    } catch (error: any) {
      // Check if it's a 403 permission error first
      if (error?.response?.status === 403) {
        console.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ User can still proceed with authentication');
        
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
        console.warn('⚠️ Bad Request: Invalid data sent to user_profiles');
        console.warn('⚠️ Data being sent:', profileData);
        console.warn('⚠️ Error details:', error?.response?.data);
        
        // Check if it's a unique constraint violation (user already exists)
        const errorData = error?.response?.data;
        if (errorData?.errors?.[0]?.extensions?.code === 'RECORD_NOT_UNIQUE') {
          console.log('✅ User already exists, fetching existing profile...');
          try {
            // Try to fetch the existing user profile
            const existingUser = await this.getUserProfileByClerkId(profileData.clerk_user_id);
            if (existingUser) {
              console.log('✅ Found existing user profile:', existingUser);
              return existingUser;
            }
          } catch (fetchError) {
            console.warn('⚠️ Failed to fetch existing user profile:', fetchError);
          }
        }
        
        console.warn('⚠️ This might be due to missing required fields or invalid field values');
        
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
      console.error('❌ Failed to create user profile:', error);
      console.error('❌ Error response:', error?.response?.data);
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
  }): Promise<any> {
    try {
      console.log('🔄 Creating stylist profile:', stylistData);
      
      // Try SDK call first
      try {
        const response = await directus.request(createItem('stylist_profiles', stylistData));
        console.log('✅ Stylist profile created via SDK:', response);
        return response;
      } catch (sdkError: any) {
        console.warn('⚠️ SDK call failed, trying direct API call:', sdkError?.message);
        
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
        console.log('✅ Stylist profile created via direct API:', directData);
        return directData.data || directData;
      }
    } catch (error: any) {
      // Check if it's a 403 permission error first
      if (error?.response?.status === 403) {
        console.warn('⚠️ Permission denied: API token lacks create permissions for stylist_profiles');
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ User can still proceed with authentication');
        
        // Return a mock response to allow the flow to continue
        return {
          ...stylistData,
          id: Date.now(), // Generate a temporary ID
          created_via_fallback: true
        };
      }
      
      // Check if it's a 400 bad request error
      if (error?.response?.status === 400) {
        console.warn('⚠️ Bad Request: Invalid data sent to stylist_profiles');
        console.warn('⚠️ Data being sent:', stylistData);
        console.warn('⚠️ Error details:', error?.response?.data);
        console.warn('⚠️ This might be due to missing required fields or invalid field values');
        
        // Return a mock response to allow the flow to continue
        return {
          ...stylistData,
          id: Date.now(), // Generate a temporary ID
          created_via_fallback: true
        };
      }
      
      // Log other errors
      console.error('❌ Failed to create stylist profile:', error);
      console.error('❌ Error response:', error?.response?.data);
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
      console.log('🔄 Creating client profile:', clientData);
      const response = await directus.request(createItem('client_profiles', clientData));
      console.log('✅ Client profile created:', response);
      return response;
    } catch (error: any) {
      // Check if it's a 403 permission error first
      if (error?.response?.status === 403) {
        console.warn('⚠️ Permission denied: API token lacks create permissions for client_profiles');
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ User can still proceed with authentication');
        
        // Return a mock response to allow the flow to continue
        return {
          ...clientData,
          id: Date.now(), // Generate a temporary ID
          created_via_fallback: true
        };
      }
      
      // Log other errors
      console.error('❌ Failed to create client profile:', error);
      throw error;
    }
  },

  async uploadCoverImage(stylistId: number, imageFile: File): Promise<any> {
    try {
      console.log('📤 Uploading cover image for stylist:', stylistId);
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
      console.log('✅ Cover image uploaded:', fileData.data.id);

      // Update stylist profile with cover image
      await directus.request(updateItem('stylist_profiles', stylistId, {
        cover_image: fileData.data.id
      }));

      return fileData.data;
    } catch (error) {
      console.error('❌ Failed to upload cover image:', error);
      throw error;
    }
  },

  async uploadMultiplePortfolioImages(stylistId: number, imageFiles: File[]): Promise<any[]> {
    try {
      console.log('📤 Uploading portfolio images for stylist:', stylistId);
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
        console.log('✅ Portfolio image uploaded:', fileData.data.id);
      }

      // Link portfolio images through junction table
      for (const fileId of uploadedFiles) {
        await directus.request(createItem('stylist_profiles_files', {
          stylist_profiles_id: parseInt(stylistId.toString()),
          directus_files_id: fileId
        }));
        console.log('✅ Portfolio image linked to stylist:', fileId, 'with stylist ID:', parseInt(stylistId.toString()));
      }

      return uploadedFiles;
    } catch (error) {
      console.error('❌ Failed to upload portfolio images:', error);
      throw error;
    }
  },

  async getStylists(): Promise<StylistWithProfileData[]> {
    try {
      console.log('🔍 Fetching stylists...');
      const response = await directus.request(readItems('stylist_profiles', {
        fields: ['*', 'portfolio.*', 'portfolio.directus_files_id.*', 'services.services_id.*']
      }));
      const stylists = response || [];
      if (stylists.length === 0) return [];

      const result = stylists.map((stylist: any) => ({
        stylist: {
          ...stylist,
          portfolio: stylist.portfolio?.map((img: any) => ({
            id: img.id,
            directus_files_id: img.directus_files_id?.id || img.directus_files_id,
            url: img.directus_files_id?.id 
              ? `${getDirectusUrl()}/assets/${img.directus_files_id.id}?access_token=${DIRECTUS_TOKEN}`
              : `${getDirectusUrl()}/assets/${img.directus_files_id}?access_token=${DIRECTUS_TOKEN}`
          })) || [],
          services: stylist.services?.map((s: any) => s.services_id).filter((s: any) => s !== null && s !== undefined) || []
        },
        profile: {
          id: stylist.clerk_user_id,
          first_name: stylist.first_name || '',
          last_name: stylist.last_name || '',
          phone_number: stylist.phone_number || '',
          bio: stylist.bio || '',
          email: stylist.clerk_user_id, // We'll use clerk_user_id as email fallback
          date_created: stylist.date_created || new Date().toISOString(),
          date_updated: stylist.date_updated || new Date().toISOString()
        }
      }));

      console.log('✅ Fetched stylists with profiles, portfolio, and services:', result.length);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch stylists:', error);
      return [];
    }
  },

  async getStylistById(stylistId: string): Promise<StylistWithProfileData | null> {
    try {
      console.log('🔍 Fetching stylist by ID...', { stylistId });

      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['*', 'cover_image.*', 'portfolio.*', 'services.services_id.*']
      }));

      const stylistProfile = response[0];
      if (!stylistProfile) {
        console.log('📭 No stylist found with that ID');
        return null;
      }

      // Debug cover image data
      console.log('🔍 getStylistById: Cover image data:', {
        cover_image: stylistProfile.cover_image,
        cover_image_type: typeof stylistProfile.cover_image,
        cover_image_keys: stylistProfile.cover_image ? Object.keys(stylistProfile.cover_image) : 'N/A'
      });
      
      // Debug availability and social media data
      console.log('🔍 getStylistById: Availability data:', {
        availability: stylistProfile.availability,
        availability_type: typeof stylistProfile.availability
      });
      
      console.log('🔍 getStylistById: Social media data:', {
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
          services: stylistProfile.services?.map((s: any) => s.services_id).filter((s: any) => s !== null) || []
        } as unknown as SimpleStylist,
        profile: user as SimpleProfile,
      };

      console.log('✅ Fetched single stylist with profile:', result);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch stylist by ID:', error);
      return null;
    }
  },

  async getFeaturedStylists(limit: number = 6): Promise<StylistWithProfileData[]> {
    try {
      console.log('⭐ Fetching featured stylists...');

      // First try to get stylists with high ratings or is_featured
      let response = await directus.request(readItems('stylist_profiles', {
        filter: { ratings: { _gte: 4 } },
        limit
      }));
      let stylists = response || [];

      // If no high-rated stylists, get any stylists as fallback
      if (stylists.length === 0) {
        console.log('📭 No high-rated stylists found, fetching any stylists...');
        response = await directus.request(readItems('stylist_profiles', {
          limit,
          sort: ['-date_created']
        }));
        stylists = response || [];
      }

      if (stylists.length === 0) {
        console.log('📭 No stylists found in database');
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
          console.warn(`Failed to process featured stylist ${stylist.clerk_user_id}:`, error);
        }
      }

      console.log('✅ Featured stylists with profiles:', featuredStylists.length);
      return featuredStylists;
    } catch (error) {
      console.error('❌ Failed to fetch featured stylists:', error);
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
      console.log('🔍 Searching stylists with filters:', filters);

      const filter: any = {};
      
      if (filters.query) {
        filter._or = [
          { business_name: { _icontains: filters.query } },
          { stylist_name: { _icontains: filters.query } },
          { bio: { _icontains: filters.query } }
        ];
      }

      if (filters.location) {
        filter.business_address = { _icontains: filters.location };
      }

      if (filters.priceRange) {
        filter.ratings = {
          _gte: filters.priceRange[0],
          _lte: filters.priceRange[1]
        };
      }

      const limit = filters.limit || 20;
      const response = await directus.request(readItems('stylist_profiles', {
        filter,
        limit,
        fields: ['*', 'services.services_id.*']
      }));
      const stylists = response || [];

      if (stylists.length === 0) {
        console.log('📭 No search results found in database');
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
          console.warn(`Failed to process search result ${stylist.clerk_user_id}:`, error);
        }
      }

      console.log('✅ Search results with profiles:', searchResults.length);
      return searchResults;
    } catch (error) {
      console.error('❌ Failed to search stylists:', error);
      return [];
    }
  },

  async getReviewsForStylist(stylistId: string): Promise<any[]> {
    try {
      console.log('📝 Fetching reviews for stylist...', { stylistId });
      const response = await directus.request(readItems('reviews', {
        filter: { stylist: { _eq: stylistId } }
      }));
      console.log('✅ Fetched reviews:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  async getServices(stylistId: number): Promise<SimpleService[]> {
    try {
      console.log('🔍 Fetching services for stylist...', { stylistId });
      
      // First try to get services via the junction table
      try {
        const junctionResponse = await directus.request(readItems('stylist_profiles_services', {
          filter: { stylist_profiles_id: { _eq: stylistId } },
          fields: ['services_id.*']
        }));
        const services = junctionResponse
          ?.map((j: any) => j.services_id)
          .filter((service: any) => service != null) || [];
        console.log('✅ Fetched services via junction table:', services.length);
        return services;
      } catch (junctionError) {
        console.warn('⚠️ Junction table query failed, trying direct relation:', junctionError);
        
        // Fallback to direct relation query
        const response = await directus.request(readItems('stylist_profiles', {
          filter: { id: { _eq: stylistId } },
          fields: ['services.services_id.*']
        }));
        const services = response[0]?.services
          ?.map((s: any) => s.services_id)
          .filter((service: any) => service != null) || [];
        console.log('✅ Fetched services via direct relation:', services.length);
        return services;
      }
    } catch (error) {
      console.error('❌ Failed to fetch services:', error);
      return [];
    }
  },

  async createService(serviceData: any): Promise<any> {
    try {
      console.log('🔧 Creating service...', { name: serviceData.name });
      const response = await directus.request(createItem('services', serviceData));
      console.log('✅ Service created:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to create service:', error);
      return null;
    }
  },

  async deleteService(serviceId: number): Promise<boolean> {
    try {
      console.log('🗑️ Deleting service...', { serviceId });
      await directus.request(deleteItem('services', serviceId));
      console.log('✅ Service deleted');
      return true;
    } catch (error) {
      console.error('❌ Failed to delete service:', error);
      return false;
    }
  },

  async updateService(serviceId: number, serviceData: any): Promise<any> {
    try {
      console.log('🔧 Updating service...', { serviceId });
      const response = await directus.request(updateItem('services', serviceId, serviceData));
      console.log('✅ Service updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to update service:', error);
      return null;
    }
  },

  async linkServiceToStylist(stylistId: number, serviceId: number): Promise<any> {
    try {
      console.log('🔗 Linking service to stylist...', { stylistId, serviceId });
      
      // First check if the link already exists
      const existingLinks = await directus.request(readItems('stylist_profiles_services', {
        filter: {
          stylist_profiles_id: { _eq: stylistId },
          services_id: { _eq: serviceId }
        }
      }));
      
      if (existingLinks && existingLinks.length > 0) {
        console.log('✅ Service already linked to stylist');
        return existingLinks[0];
      }
      
      // Create the link
      const response = await directus.request(createItem('stylist_profiles_services', {
        stylist_profiles_id: stylistId,
        services_id: serviceId
      }));
      console.log('✅ Service linked to stylist:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to link service to stylist:', error);
      console.error('Error details:', error);
      return null;
    }
  },

  async unlinkServiceFromStylist(junctionId: number): Promise<void> {
    try {
      console.log('🔓 Unlinking service from stylist...', { junctionId });
      await directus.request(deleteItem('stylist_profiles_services', junctionId));
      console.log('✅ Service unlinked from stylist');
    } catch (error) {
      console.error('❌ Failed to unlink service from stylist:', error);
    }
  },

  async getStylistServiceJunctions(stylistId: number): Promise<any[]> {
    try {
      console.log('🔍 Fetching stylist service junctions...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles_services', {
        filter: { stylist_profiles_id: { _eq: stylistId } }
      }));
      console.log('✅ Fetched service junctions:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch service junctions:', error);
      return [];
    }
  },

  async getStylistBookings(stylistId: number): Promise<any[]> {
    try {
      console.log('📅 Fetching bookings for stylist...', { stylistId });
      const response = await directus.request(readItems('bookings', {
        filter: { stylist_id: { _eq: stylistId } },
        fields: ['*', 'client_id.*', 'service_id.*'],
        sort: ['-date_created']
      }));
      console.log('✅ Fetched bookings:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch bookings:', error);
      return [];
    }
  },

  async updateBookingStatus(bookingId: string, status: string): Promise<any> {
    try {
      console.log('🔄 Updating booking status...', { bookingId, status });
      const response = await directus.request(updateItem('bookings', bookingId, { status }));
      console.log('✅ Booking status updated');
      return response;
    } catch (error) {
      console.error('❌ Failed to update booking status:', error);
      throw error;
    }
  },

  async getStylistReviews(stylistId: number): Promise<any[]> {
    try {
      console.log('⭐ Fetching reviews for stylist...', { stylistId });
      const response = await directus.request(readItems('reviews', {
        filter: { stylist_id: { _eq: stylistId } },
        fields: ['*', 'client_id.*', 'booking_id.*'],
        sort: ['-date_created']
      }));
      console.log('✅ Fetched reviews:', response.length);
      return response || [];
    } catch (error) {
      console.error('❌ Failed to fetch reviews:', error);
      return [];
    }
  },

  async addReviewResponse(reviewId: string, response: string): Promise<any> {
    try {
      console.log('💬 Adding review response...', { reviewId });
      const result = await directus.request(updateItem('reviews', reviewId, {
        stylist_response: response,
        response_date: new Date().toISOString()
      }));
      console.log('✅ Review response added');
      return result;
    } catch (error) {
      console.error('❌ Failed to add review response:', error);
      throw error;
    }
  },

  async flagReview(reviewId: string): Promise<any> {
    try {
      console.log('🚩 Flagging review...', { reviewId });
      const result = await directus.request(updateItem('reviews', reviewId, {
        status: 'flagged',
        flagged_date: new Date().toISOString()
      }));
      console.log('✅ Review flagged');
      return result;
    } catch (error) {
      console.error('❌ Failed to flag review:', error);
      throw error;
    }
  },

  async updateStylistProfile(stylistId: number, profileData: any): Promise<any> {
    try {
      console.log('👤 Updating stylist profile...', { stylistId, profileData });
      const result = await directus.request(updateItem('stylist_profiles', stylistId, profileData));
      console.log('✅ Stylist profile updated');
      return result;
    } catch (error) {
      console.error('❌ Failed to update stylist profile:', error);
      throw error;
    }
  },

  async updateUserProfile(profileId: string, profileData: any): Promise<any> {
    try {
      console.log('👤 Updating user profile...', { profileId, profileData });
      const result = await directus.request(updateItem('profiles', profileId, profileData));
      console.log('✅ User profile updated');
      return result;
    } catch (error) {
      console.error('❌ Failed to update user profile:', error);
      throw error;
    }
  },

  async getPortfolioImages(stylistId: string): Promise<SimplePortfolioImage[]> {
    try {
      console.log('🖼️ Fetching portfolio images for stylist...', { stylistId });
      const response = await directus.request(readItems('stylist_profiles', {
        filter: { id: { _eq: stylistId } },
        fields: ['portfolio.*', 'portfolio.directus_files_id.id']
      }));
      const images = response[0].portfolio.map((img: any) => ({
        id: img.id, // This is the junction record ID
        directus_files_id: img.directus_files_id.id,
        url: `${getDirectusUrl()}/assets/${img.directus_files_id.id}`
      }));
      console.log('✅ Fetched portfolio images:', images.length);
      return images || [];
    } catch (error) {
      console.error('❌ Failed to fetch portfolio images:', error);
      return [];
    }
  },

  async uploadPortfolioImage(stylistId: string, image: File): Promise<any> {
    try {
      console.log('📤 Uploading portfolio image...', { stylistId, imageName: image.name });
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

      console.log('✅ Image uploaded and linked to stylist profile');
      return response;
    } catch (error) {
      console.error('❌ Failed to upload portfolio image:', error);
      return null;
    }
  },

  async unlinkPortfolioImage(stylistId: string, portfolioImageId: number): Promise<void> {
    try {
      console.log('🗑️ Unlinking portfolio image...', { stylistId, portfolioImageId });
      await directus.request(updateItem('stylist_profiles', stylistId, {
        portfolio: {
          delete: [portfolioImageId]
        }
      }));
      console.log('✅ Portfolio image unlinked');
    } catch (error) {
      console.error('❌ Failed to unlink portfolio image:', error);
    }
  },

  async updateBusinessHours(stylistId: string, businessHours: SimpleBusinessHours): Promise<any> {
    try {
      console.log('🏢 Updating business hours for stylist...', { stylistId });
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        availability: businessHours
      }));
      console.log('✅ Business hours updated');
      return response;
    } catch (error) {
      console.error('❌ Failed to update business hours:', error);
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
      console.log('🔍 Creating or getting client profile:', clientData.id);
      
      // First try to get existing client profile
      const existingClientProfiles = await directus.request(readItems('client_profiles', {
        filter: { clerk_user_id: { _eq: clientData.id } },
        limit: 1
      }));

      if (existingClientProfiles.length > 0) {
        console.log('✅ Found existing client profile');
        return existingClientProfiles[0];
      }

      // Validate required fields before creating
      if (!clientData.id || !clientData.email) {
        console.warn('⚠️ Missing required fields for client profile creation');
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

      console.log('✅ Created new client profile');
      return clientProfile;
    } catch (error: any) {
      // Check if it's a 400 validation error
      if (error?.response?.status === 400) {
        console.warn('⚠️ Validation error: Invalid data for client profile creation');
        console.warn('⚠️ This might be due to missing required fields or invalid data format');
        console.warn('⚠️ Client can still proceed with authentication');
        return null;
      }
      
      // Check if it's a 403 permission error
      if (error?.response?.status === 403) {
        console.warn('⚠️ Permission denied: API token lacks create permissions for client_profiles');
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ Client can still proceed with authentication');
        return null;
      }
      
      // Log other errors
      console.error('❌ Failed to create/get client profile:', error);
      return null;
    }
  },

  // Create user profile (for stylists)

  async updateStylistLocation(stylistId: string, location: any): Promise<any> {
    try {
      console.log('🔄 Updating stylist location:', stylistId);
      const response = await directus.request(updateItem('stylist_profiles', stylistId, {
        location_latitude: location.latitude,
        location_longitude: location.longitude,
        business_address: location.address
      }));
      console.log('✅ Stylist location updated:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to update stylist location:', error);
      throw error;
    }
  },

  // Service management methods
  async getServiceById(serviceId: number): Promise<any> {
    try {
      const response = await directus.request(readItem('services', serviceId));
      return response;
    } catch (error) {
      console.error('❌ Failed to get service by ID:', error);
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
      console.error('❌ Failed to get all services:', error);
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
      console.error('❌ Failed to get junction entries:', error);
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
      console.error('❌ Failed to get stylist junction entries:', error);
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
      console.error('❌ Failed to get service junction entries:', error);
      return [];
    }
  },

  async deleteJunctionEntry(junctionId: number): Promise<boolean> {
    try {
      await directus.request(deleteItem('stylist_profiles_services', junctionId));
      console.log('✅ Junction entry deleted:', junctionId);
      return true;
    } catch (error) {
      console.error('❌ Failed to delete junction entry:', error);
      return false;
    }
  }
};