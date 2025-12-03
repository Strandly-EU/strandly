import { logger } from '@/utils/logger';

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
  location_postal_code?: string;
  service_postal_codes?: string[];
  service_radius_km?: number;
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
  // In development, use the full URL directly
  if (import.meta.env.DEV) {
    // First try to get the URL from environment, fallback to local development URL
    const devUrl = import.meta.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
    
    // Ensure the URL has a protocol
    if (devUrl.startsWith('http')) {
      return devUrl.endsWith('/') ? devUrl.slice(0, -1) : devUrl;
    }
    
    // If it's a relative path, construct full URL
    if (devUrl.startsWith('/')) {
      return `${window.location.origin}${devUrl}`;
    }
    
    return devUrl;
  }
  // In production, use the full URL
  return import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || 'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW';

if (!DIRECTUS_URL) {
  logger.error('❌ Missing required environment variable: VITE_DIRECTUS_URL');
  throw new Error('Missing required environment variable: VITE_DIRECTUS_URL');
}

// Initialize Directus client with auth token
// const directus = createDirectus(DIRECTUS_URL)
//   .with(rest())
//   .with(staticToken(DIRECTUS_TOKEN));

// Helper function to make API calls
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  
  console.log('[Directus] →', { url, method: options.method || 'GET' });

  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  if (DIRECTUS_TOKEN) {
    headers.set('Authorization', `Bearer ${DIRECTUS_TOKEN}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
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
    async searchStylists(params: any = {}) {
      // Use simpleDirectusApi.searchStylists which has proper status filtering
      try {
        const stylists = await simpleDirectusApi.searchStylists(params);
        return { data: stylists.map(s => s.stylist), error: null };
      } catch (error: any) {
        logger.error('Error in unified searchStylists:', error);
        return { data: [], error: error.message };
      }
    },
    async getFeaturedStylists(limit: number = 6) {
      // Use simpleDirectusApi.getFeaturedStylists which has proper status filtering
      try {
        const stylists = await simpleDirectusApi.getFeaturedStylists(limit);
        return { data: stylists.map(s => s.stylist), error: null };
      } catch (error: any) {
        logger.error('Error in unified getFeaturedStylists:', error);
        return { data: [], error: error.message };
      }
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
      logger.debug('🔍 Getting current user from Directus...', { userId, userIdType: typeof userId });
      if (!userId || userId === 'NaN' || userId === 'undefined') {
        throw new Error(`Invalid user ID: ${userId}`);
      }
      const response = await directusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${userId}`);
      const users = response.data || [];
      return { user: users[0] || null, error: null };
    } catch (error) {
      logger.error('❌ Failed to get current user:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getUserByClerkId(clerkUserId: string) {
    try {
      logger.debug('🔍 Getting user by Clerk ID...', { clerkUserId, clerkUserIdType: typeof clerkUserId });
      if (!clerkUserId || clerkUserId === 'NaN' || clerkUserId === 'undefined') {
        throw new Error(`Invalid Clerk user ID: ${clerkUserId}`);
      }
      const response = await directusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      const users = response.data || [];
      return { user: users[0] || null, error: null };
    } catch (error) {
      logger.error('❌ Failed to get user by Clerk ID:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createUserFromClerk(clerkUser: any) {
    try {
      logger.debug('👤 Creating user from Clerk data...', { clerkUserId: clerkUser.id });
      const userData = {
        clerk_user_id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress,
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        // Don't set avatar field - it expects a UUID file reference, not a URL
        // avatar: clerkUser.imageUrl,
        status: 'active',
        user_type: (() => {
          let userType = clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType;
          
          // Fallback: Detect stylist based on email or name patterns
          if (!userType) {
            const email = clerkUser.emailAddresses?.[0]?.emailAddress || '';
            const emailLower = email.toLowerCase();
            const firstNameLower = (clerkUser.firstName || '').toLowerCase();
            const lastNameLower = (clerkUser.lastName || '').toLowerCase();
            
            if (emailLower.includes('stylist') || 
                firstNameLower.includes('stylist') || 
                lastNameLower.includes('stylist')) {
              userType = 'stylist';
              logger.debug(`🔍 Fallback detection: User ${email} detected as stylist based on email/name pattern`);
            } else {
              userType = 'client';
            }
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
      logger.error('❌ Failed to create user from Clerk:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getStylistProfile(clerkUserId: string) {
    try {
      logger.debug('🔍 Getting stylist profile...', { clerkUserId });
      const response = await directusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      const profiles = response.data || [];
      return { profile: profiles[0] || null, error: null };
    } catch (error) {
      logger.error('❌ Failed to get stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createStylistProfile(clerkUserId: string, data: any) {
    try {
      logger.debug('👤 Creating stylist profile...', { clerkUserId });
      const profileData = {
        clerk_user_id: clerkUserId,
        business_name: data.business_name || `${data.first_name} ${data.last_name}`,
        stylist_name: `${data.first_name} ${data.last_name}`,
        business_address: data.business_address || '',
        business_phone: data.business_phone || '',
        business_email: data.email,
        years_experience: data.years_experience || 0,
        experience_description: data.experience_description || 'Professional stylist',
        achievements: [],
        total_bookings: 0,
        is_top_rated: false,
        is_featured: false,
        is_verified: false,
        status: 'pending',
        ratings: 5.0,
        badges: [],
        bio: data.bio || '',
        head_line: data.head_line || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await directusRequest('/items/stylist_profiles', {
        method: 'POST',
        body: JSON.stringify(profileData)
      });
      return { profile: response.data, error: null };
    } catch (error) {
      logger.error('❌ Failed to create stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
};