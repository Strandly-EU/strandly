import { simpleDirectusApi } from './simple-directus-api';

// Type definitions
export interface StylistWithUser {
  id: string;
  user_id: string;
  business_name?: string;
  business_description?: string;
  cover_image?: string;
  location_latitude?: number;
  location_longitude?: number;
  is_featured?: boolean;
  is_verified?: boolean;
  ratings?: number;
  bio?: string;
  badges?: string[];
  social_links?: {
    whatsapp?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
  };
  social_instagram?: string;
  social_website?: string;
  social_whatsapp?: string;
  social_facebook?: string;
  availability?: Record<string, any>;
  specialties?: string[];
  skills?: any[];
  first_name?: string;
  last_name?: string;
  location_city?: string;
  location_address?: string;
  location_country?: string;
  profile?: {
    avatar?: string;
  };
  user: {
    id: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    avatar?: string;
    location_city?: string;
    location_address?: string;
    location_country?: string;
    location_latitude?: number;
    location_longitude?: number;
    bio?: string;
  };
  // Additional properties used in components
  clerk_user_id?: string;
  stylist_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  stylist_profile_picture_url?: string;
}

export interface UnifiedUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  user_type: 'client' | 'stylist';
  avatar?: string;
  phone_number?: string;
  bio?: string;
  location?: string;
  status: string;
  date_created: string;
}

export interface StylistProfile {
  id: string;
  user_id: string;
  business_name?: string;
  business_description?: string;
  cover_image?: string;
  location_latitude?: number;
  location_longitude?: number;
  is_featured?: boolean;
  is_verified?: boolean;
  specialties?: string[];
  years_experience?: number;
  total_bookings?: number;
  rating?: number;
  total_reviews?: number;
}

export interface ClientProfile {
  id: string;
  user_id: string;
  first_name?: string;
  last_name?: string;
  avatar?: string;
  phone_number?: string;
  bio?: string;
  location?: string;
  preferences?: any;
}

// Directus configuration
// Create proper URL for Directus SDK
const getDirectusUrl = () => {
  // In development, use the full URL
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
  }
  // In production, use the Directus server URL directly
  return import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Initialize Directus client with auth token
// const directus = createDirectus(DIRECTUS_URL)
//   .with(rest())
//   .with(staticToken(DIRECTUS_TOKEN));

// Helper function to make API calls
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    let parsed: any = {};
    try { parsed = text ? JSON.parse(text) : {}; } catch {}
    throw new Error(`Directus API error: ${response.status} - ${parsed.errors?.[0]?.message || response.statusText}`);
  }

  return response.json();
}

export const unifiedDirectusApi = {
  ...simpleDirectusApi,
  
  // Search methods
  search: {
    async searchStylists(_params: any) {
      // Placeholder implementation
      return { data: [], error: null };
    },
    async getFeaturedStylists(_limit: number) {
      // Placeholder implementation
      return { data: [], error: null };
    }
  },
  
  // Stylist methods
  stylists: {
    async getPublicStylistProfile(_id: string) {
      // Placeholder implementation
      return { data: null, error: null };
    }
  },
  
  // User methods
  users: {
    async getCurrentUser(_userId: string) {
      // Placeholder implementation
      return { user: null, error: null };
    }
  },
  
  async getCurrentUser(userId: string) {
    try {
      console.log('🔍 Getting current user from Directus...', { userId, userIdType: typeof userId });
      if (!userId || userId === 'NaN' || userId === 'undefined') {
        throw new Error(`Invalid user ID: ${userId}`);
      }
      const response = await directusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${userId}`);
      const users = response.data || [];
      return { user: users[0] || null, error: null };
    } catch (error) {
      console.error('❌ Failed to get current user:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getUserByClerkId(clerkUserId: string) {
    try {
      console.log('🔍 Getting user by Clerk ID...', { clerkUserId, clerkUserIdType: typeof clerkUserId });
      if (!clerkUserId || clerkUserId === 'NaN' || clerkUserId === 'undefined') {
        throw new Error(`Invalid Clerk user ID: ${clerkUserId}`);
      }
      const response = await directusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      const users = response.data || [];
      return { user: users[0] || null, error: null };
    } catch (error) {
      console.error('❌ Failed to get user by Clerk ID:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createUserFromClerk(clerkUser: any) {
    try {
      console.log('👤 Creating user from Clerk data...', { clerkUserId: clerkUser.id });
      const userData = {
        clerk_user_id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress,
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        // Don't set avatar field - it expects a UUID file reference, not a URL
        // avatar: clerkUser.imageUrl,
        status: 'active',
        user_type: (() => {
          // User type should be determined by the user's choice during signup
          // This should be passed in the metadata from the frontend
          let userType = clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType;
          
          // If no user type is provided, this indicates a problem with the signup flow
          if (!userType) {
            const email = clerkUser.emailAddresses?.[0]?.emailAddress || '';
            console.error(`❌ No user type provided for user ${email}. This indicates a problem with the signup flow.`);
            console.error(`❌ User should have selected 'stylist' or 'client' during signup.`);
            console.error(`❌ Falling back to 'client' as default, but this should be investigated.`);
            userType = 'client'; // Default fallback, but this should not happen in normal flow
          }
          
          return userType;
        })()
      };

      const response = await directusRequest('/items/user_profiles', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      return { user: response.data, error: null };
    } catch (error) {
      console.error('❌ Failed to create user from Clerk:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getStylistProfile(clerkUserId: string) {
    try {
      console.log('🔍 Getting stylist profile...', { clerkUserId });
      const response = await directusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      const profiles = response.data || [];
      return { profile: profiles[0] || null, error: null };
    } catch (error) {
      console.error('❌ Failed to get stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createStylistProfile(clerkUserId: string, data: any) {
    console.log('🔄 WEBHOOK MODE: Skipping direct stylist profile creation');
    console.log('📋 Profile data will be handled by webhook:', { clerkUserId, data });
    
    // Instead of creating directly, wait for webhook to create the profile
    // Return a mock response to allow the flow to continue
    return {
      profile: {
        clerk_user_id: clerkUserId,
        business_name: data.business_name || `${data.first_name} ${data.last_name}`,
        first_name: data.first_name,
        last_name: data.last_name,
        headline: data.headline || '',
        bio: data.bio || '',
        created_via_webhook: true,
        message: 'Profile will be created by webhook with headline and availability'
      },
      error: null
    };
  }
};