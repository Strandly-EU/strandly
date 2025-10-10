import { simpleDirectusApi } from './simple-directus-api';

// Directus configuration
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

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
  
  async getCurrentUser(userId: string) {
    try {
      console.log('🔍 Getting current user from Directus...', { userId });
      const response = await directusRequest(`/users/me`);
      return { user: response.data, error: null };
    } catch (error) {
      console.error('❌ Failed to get current user:', error);
      return { user: null, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  async getUserByClerkId(clerkUserId: string) {
    try {
      console.log('🔍 Getting user by Clerk ID...', { clerkUserId });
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
  }
};