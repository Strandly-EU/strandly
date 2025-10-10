import { simpleDirectusApi } from './simple-directus-api';
import { createDirectus, rest, createItem, readItems, updateItem, deleteItem, staticToken } from '@directus/sdk';

// Directus configuration
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Use proxy in development to avoid CORS issues
const isDevelopment = import.meta.env.DEV;
const baseUrl = isDevelopment ? 'http://localhost:8085/api' : DIRECTUS_URL;

// Initialize Directus client with auth token
const directus = createDirectus(baseUrl)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

// Helper function to make API calls
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  // Use Vite proxy in development to avoid CORS issues
  const isDevelopment = import.meta.env.DEV;
  const baseUrl = isDevelopment ? '/api' : DIRECTUS_URL;
  const url = `${baseUrl}${endpoint}`;
  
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
        avatar: clerkUser.imageUrl,
        status: 'active',
        user_type: clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType || 'client'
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
    try {
      console.log('👤 Creating stylist profile...', { clerkUserId });
      const profileData = {
        clerk_user_id: clerkUserId,
        business_name: data.business_name || `${data.first_name} ${data.last_name} Studio`,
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
      console.error('❌ Failed to create stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
};