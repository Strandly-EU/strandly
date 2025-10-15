import { simpleDirectusApi } from './simple-directus-api';

// Type definitions
export interface RobustUser {
  id: string;
  clerk_user_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  user_type: 'client' | 'stylist';
  status: string;
  created_via_fallback?: boolean;
}

export interface RobustStylistProfile {
  id: string;
  clerk_user_id: string;
  business_name?: string;
  stylist_name?: string;
  bio?: string;
  head_line?: string;
  years_experience?: number;
  status: string;
  created_via_fallback?: boolean;
}

// Directus configuration
const getDirectusUrl = () => {
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
  }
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

// Helper function to make API calls with robust error handling
async function robustDirectusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  
  try {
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
      
      // Handle specific error cases
      if (response.status === 403) {
        console.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
        console.warn('⚠️ This is likely a backend configuration issue');
        console.warn('⚠️ User can still proceed with authentication');
        throw new Error('PERMISSION_DENIED');
      }
      
      if (response.status === 400) {
        console.warn('⚠️ Bad request: Invalid data format or duplicate record');
        console.warn('⚠️ Response details:', parsed);
        throw new Error('BAD_REQUEST');
      }
      
      throw new Error(`Directus API error: ${response.status} - ${parsed.errors?.[0]?.message || response.statusText}`);
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error && error.message === 'PERMISSION_DENIED') {
      throw error;
    }
    if (error instanceof Error && error.message === 'BAD_REQUEST') {
      throw error;
    }
    console.error('❌ Directus request failed:', error);
    throw error;
  }
}

// Fallback data storage in localStorage
const FALLBACK_STORAGE_KEY = 'strandly_fallback_data';

interface FallbackData {
  users: Record<string, RobustUser>;
  stylistProfiles: Record<string, RobustStylistProfile>;
}

function getFallbackData(): FallbackData {
  try {
    const stored = localStorage.getItem(FALLBACK_STORAGE_KEY);
    return stored ? JSON.parse(stored) : { users: {}, stylistProfiles: {} };
  } catch {
    return { users: {}, stylistProfiles: {} };
  }
}

function saveFallbackData(data: FallbackData) {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('⚠️ Failed to save fallback data:', error);
  }
}

function createFallbackUser(clerkUser: any): RobustUser {
  return {
    id: `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    clerk_user_id: clerkUser.id,
    email: clerkUser.emailAddresses[0]?.emailAddress || '',
    first_name: clerkUser.firstName || '',
    last_name: clerkUser.lastName || '',
    user_type: clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType || 'client',
    status: 'active',
    created_via_fallback: true
  };
}

function createFallbackStylistProfile(clerkUserId: string, data: any): RobustStylistProfile {
  return {
    id: `fallback_stylist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    clerk_user_id: clerkUserId,
    business_name: data.business_name || `${data.first_name} ${data.last_name} Studio`,
    stylist_name: `${data.first_name} ${data.last_name}`,
    bio: data.bio || '',
    head_line: data.head_line || '',
    years_experience: data.years_experience || 0,
    status: 'active',
    created_via_fallback: true
  };
}

export const robustDirectusApi = {
  ...simpleDirectusApi,
  
  async getUserByClerkId(clerkUserId: string) {
    try {
      console.log('🔍 Getting user by Clerk ID...', { clerkUserId });
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        const users = response.data || [];
        if (users.length > 0) {
          return { user: users[0], error: null };
        }
      } catch (error) {
        console.warn('⚠️ Directus API failed, checking fallback data:', error);
      }
      
      // Fallback to localStorage
      const fallbackData = getFallbackData();
      const fallbackUser = fallbackData.users[clerkUserId];
      if (fallbackUser) {
        console.log('✅ Found user in fallback data');
        return { user: fallbackUser, error: null };
      }
      
      return { user: null, error: null };
    } catch (error) {
      console.error('❌ Failed to get user by Clerk ID:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createUserFromClerk(clerkUser: any) {
    try {
      console.log('👤 Creating user from Clerk data...', { clerkUserId: clerkUser.id });
      
      // First try Directus API
      try {
        const userData = {
          clerk_user_id: clerkUser.id,
          email: clerkUser.emailAddresses[0]?.emailAddress,
          first_name: clerkUser.firstName || '',
          last_name: clerkUser.lastName || '',
          status: 'published',
          user_type: clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType || 'client'
        };

        const response = await robustDirectusRequest('/items/user_profiles', {
          method: 'POST',
          body: JSON.stringify(userData)
        });
        
        console.log('✅ User created successfully in Directus');
        return { user: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, creating fallback user');
          
          // Create fallback user
          const fallbackUser = createFallbackUser(clerkUser);
          const fallbackData = getFallbackData();
          fallbackData.users[clerkUser.id] = fallbackUser;
          saveFallbackData(fallbackData);
          
          console.log('✅ User created successfully in fallback storage');
          return { user: fallbackUser, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to create user from Clerk:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getStylistProfile(clerkUserId: string) {
    try {
      console.log('🔍 Getting stylist profile...', { clerkUserId });
      
      // First try Directus API
      try {
        const response = await robustDirectusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
        const profiles = response.data || [];
        if (profiles.length > 0) {
          return { profile: profiles[0], error: null };
        }
      } catch (error) {
        console.warn('⚠️ Directus API failed, checking fallback data:', error);
      }
      
      // Fallback to localStorage
      const fallbackData = getFallbackData();
      const fallbackProfile = fallbackData.stylistProfiles[clerkUserId];
      if (fallbackProfile) {
        console.log('✅ Found stylist profile in fallback data');
        return { profile: fallbackProfile, error: null };
      }
      
      return { profile: null, error: null };
    } catch (error) {
      console.error('❌ Failed to get stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async createStylistProfile(clerkUserId: string, data: any) {
    try {
      console.log('👤 Creating stylist profile...', { clerkUserId });
      
      // First try Directus API
      try {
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
          status: 'published',
          ratings: 5.0,
          badges: [],
          bio: data.bio || '',
          head_line: data.head_line || '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const response = await robustDirectusRequest('/items/stylist_profiles', {
          method: 'POST',
          body: JSON.stringify(profileData)
        });
        
        console.log('✅ Stylist profile created successfully in Directus');
        return { profile: response.data, error: null };
      } catch (error) {
        if (error instanceof Error && (error.message === 'PERMISSION_DENIED' || error.message === 'BAD_REQUEST')) {
          console.warn('⚠️ Directus API failed, creating fallback stylist profile');
          
          // Create fallback stylist profile
          const fallbackProfile = createFallbackStylistProfile(clerkUserId, data);
          const fallbackData = getFallbackData();
          fallbackData.stylistProfiles[clerkUserId] = fallbackProfile;
          saveFallbackData(fallbackData);
          
          console.log('✅ Stylist profile created successfully in fallback storage');
          return { profile: fallbackProfile, error: null };
        }
        throw error;
      }
    } catch (error) {
      console.error('❌ Failed to create stylist profile:', error);
      return { profile: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Get all fallback data for debugging
  getFallbackData() {
    return getFallbackData();
  },

  // Clear fallback data
  clearFallbackData() {
    localStorage.removeItem(FALLBACK_STORAGE_KEY);
  }
};