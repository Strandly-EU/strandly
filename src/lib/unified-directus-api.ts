import { createDirectus, rest, staticToken, readItems, createItem, updateItem, deleteItem, type DirectusClient } from '@directus/sdk';

// Define schema types for our collections
interface Schema {
  user_profiles: any;
  stylist_profiles: any;
  client_profiles: any;
  client_favorites: any;
}

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

// Debug logging
console.log('🔧 Directus Config:', {
  url: DIRECTUS_URL,
  token: DIRECTUS_TOKEN ? `${DIRECTUS_TOKEN.substring(0, 10)}...` : 'MISSING'
});

const directus: DirectusClient<Schema> = createDirectus<Schema>(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

// Types
export interface UnifiedUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string;
  user_type: 'client' | 'stylist' | 'admin';
  status?: string;
  bio?: string;
  location_address?: string;
  location_city?: string;
  location_country?: string;
  location_latitude?: number;
  location_longitude?: number;
  created_at: string;
  updated_at: string;
  last_login?: string;
  is_verified?: boolean;
  gender?: string;
  profile_picture_url?: string;
  language_preference?: string;
  favorite_stylists: any[];
  appointment_history: any[];
  product_orders: any[];
  notification_preferences: any;
  privacy_settings: any;
  metadata: any;
}

export interface StylistProfile {
  id: string;
  user_id: string;
  business_name?: string;
  stylist_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  stylist_profile_picture_url?: string;
  cover_image_url?: string;
  bio?: string;
  specialties?: string[];
  badges?: string[];
  ratings?: number;
  total_reviews?: number;
  years_experience?: number;
  is_top_rated?: boolean;
  is_featured?: boolean;
  is_verified?: boolean;
  availability: any;
  social_instagram?: string;
  social_facebook?: string;
  social_website?: string;
  social_twitter?: string;
  social_linkedin?: string;
  created_at: string;
  updated_at: string;
}

export interface ClientProfile {
  id: string;
  user_id: string;
  preferences: any;
  booking_history: any[];
  favorite_stylists: any[];
  notification_settings: any;
  created_at: string;
  updated_at: string;
}

export interface StylistWithUser {
  id: string;
  user_id: string;
  business_name?: string;
  stylist_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  stylist_profile_picture_url?: string;
  cover_image_url?: string;
  bio?: string;
  specialties?: string[];
  badges?: string[];
  ratings?: number;
  total_reviews?: number;
  years_experience?: number;
  is_top_rated?: boolean;
  is_featured?: boolean;
  is_verified?: boolean;
  availability: any;
  social_instagram?: string;
  social_facebook?: string;
  social_website?: string;
  social_twitter?: string;
  social_linkedin?: string;
  created_at: string;
  updated_at: string;
  user: UnifiedUser;
}

export interface ClientWithUser {
  id: string;
  user_id: string;
  preferences: any;
  booking_history: any[];
  favorite_stylists: any[];
  notification_settings: any;
  created_at: string;
  updated_at: string;
  user: UnifiedUser;
}

// Error handling
const handleApiError = (error: any, operation: string) => {
  console.error(`❌ ${operation} failed:`, error);
  // Extra debug
  if (error?.response) {
    console.error(`[${operation}] response`, {
      status: error.response.status,
      statusText: error.response.statusText
    });
  }

  // Check for authentication errors
  if (error?.message?.includes('Invalid user credentials') || error?.response?.status === 401) {
    console.error('🔐 Authentication Error: The Directus token is invalid or expired.');
    console.error('Please check your VITE_DIRECTUS_TOKEN in the .env file.');
    console.error('You may need to generate a new token from the Directus admin interface.');
  }

  throw new Error(`${operation} failed: ${error.message || 'Unknown error'}`);
};

const logApiCall = (operation: string, params?: any) => {
  console.log(`🔍 API Call: ${operation}`, params ? { params } : '');
};

// =====================================================
// UNIFIED USERS API
// =====================================================

export const unifiedUsersApi = {
  /**
   * Get all users with optional filters
   */
  async getUsers(filters?: {
    user_type?: string;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<UnifiedUser[]> {
    try {
      logApiCall('getUsers', filters);

      const query: any = {
        limit: filters?.limit || -1,
        offset: filters?.offset || 0
      };

      if (filters?.user_type) {
        query.filter = { ...query.filter, user_type: { _eq: filters.user_type } };
      }

      if (filters?.status) {
        query.filter = { ...query.filter, status: { _eq: filters.status } };
      }

      if (filters?.search) {
        query.filter = { 
          ...query.filter,
          _or: [
            { first_name: { _icontains: filters.search } },
            { last_name: { _icontains: filters.search } },
            { email: { _icontains: filters.search } }
          ]
        };
      }

      const response = await readItems(directus, 'user_profiles', query);
      return response || [];
    } catch (error) {
      handleApiError(error, 'getUsers');
      return [];
    }
  },

  /**
   * Get a single user by ID
   */
  async getUser(userId: string): Promise<UnifiedUser | null> {
    try {
      logApiCall('getUser', { userId });

      const response = await readItems(directus, 'user_profiles', {
        filter: { id: { _eq: userId } },
        limit: 1
      });

      return response?.[0] || null;
    } catch (error) {
      handleApiError(error, 'getUser');
      return null;
    }
  },

  async getCurrentUser(clerkUserId: string): Promise<UnifiedUser | null> {
    try {
      logApiCall('getCurrentUser', { clerkUserId });

      const response = await readItems(directus, 'user_profiles', {
        filter: { id: { _eq: clerkUserId } },
        limit: 1
      });

      return response?.[0] || null;
    } catch (error) {
      handleApiError(error, 'getCurrentUser');
      return null;
    }
  },

  /**
   * Create a new user
   */
  async createUser(userData: Omit<UnifiedUser, 'created_at' | 'updated_at'>): Promise<UnifiedUser> {
    try {
      logApiCall('createUser', { email: userData.email, user_type: userData.user_type });
      
      const response = await createItem(directus, 'user_profiles', userData);
      return response;
    } catch (error) {
      handleApiError(error, 'createUser');
      throw error;
    }
  },

  /**
   * Update a user
   */
  async updateUser(userId: string, userData: Partial<UnifiedUser>): Promise<UnifiedUser> {
    try {
      logApiCall('updateUser', { userId, fields: Object.keys(userData) });
      
      const response = await updateItem(directus, 'user_profiles', userId, userData);
      return response;
    } catch (error) {
      handleApiError(error, 'updateUser');
      throw error;
    }
  },

  /**
   * Delete a user
   */
  async deleteUser(userId: string): Promise<void> {
    try {
      logApiCall('deleteUser', { userId });
      
      await deleteItem(directus, 'user_profiles', userId);
    } catch (error) {
      handleApiError(error, 'deleteUser');
      throw error;
    }
  }
};

// =====================================================
// STYLIST PROFILES API
// =====================================================

export const stylistProfilesApi = {
  /**
   * Get all stylist profiles with optional filters
   */
  async getStylistProfiles(filters?: {
    is_featured?: boolean;
    min_rating?: number;
    specialties?: string[];
    location?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<StylistProfile[]> {
    try {
      logApiCall('getStylistProfiles', filters);

      const query: any = {
        limit: filters?.limit || -1,
        offset: filters?.offset || 0
      };

      if (filters?.is_featured) {
        query.filter = { ...query.filter, is_featured: { _eq: true } };
      }

      if (filters?.min_rating) {
        query.filter = { ...query.filter, ratings: { _gte: filters.min_rating } };
      }

      if (filters?.specialties && filters.specialties.length > 0) {
        query.filter = { ...query.filter, specialties: { _contains: filters.specialties } };
      }

      if (filters?.search) {
        query.filter = { 
          ...query.filter,
          _or: [
            { business_name: { _icontains: filters.search } },
            { stylist_name: { _icontains: filters.search } },
            { business_address: { _icontains: filters.search } }
          ]
        };
      }

      const response = await readItems(directus, 'stylist_profiles', query);
      const profiles = Array.isArray(response) ? response : (response?.data || []);
      console.debug('[getStylistProfiles] query/result', { query, count: Array.isArray(profiles) ? profiles.length : 0 });
      return Array.isArray(profiles) ? profiles : [];
    } catch (error) {
      console.error('❌ getStylistProfiles failed:', error);
      return [];
    }
  },

  /**
   * Get a single stylist profile by user ID
   */
  async getStylistProfile(userId: string): Promise<StylistProfile | null> {
    try {
      logApiCall('getStylistProfile', { userId });

      // Accept multiple identifier types to improve robustness during migration:
      // - user_profiles.id (stored in stylist_profiles.user_id)
      // - stylist_profiles.id (direct stylist profile id)
      // - clerk_user_id (string that may equal user_profiles.id)
      const response = await readItems(directus, 'stylist_profiles', {
        filter: {
          _or: [
            { user_id: { _eq: userId } },
            { id: { _eq: userId } },
            { clerk_user_id: { _eq: userId } }
          ]
        },
        limit: 1
      });

      return response?.[0] || null;
    } catch (error) {
      handleApiError(error, 'getStylistProfile');
      return null;
    }
  },

  /**
   * Create a new stylist profile
   */
  async createStylistProfile(profileData: Omit<StylistProfile, 'created_at' | 'updated_at'>): Promise<StylistProfile> {
    try {
      logApiCall('createStylistProfile', { user_id: profileData.user_id });
      
      const response = await createItem(directus, 'stylist_profiles', profileData);
      return response;
    } catch (error) {
      handleApiError(error, 'createStylistProfile');
      throw error;
    }
  },

  /**
   * Update a stylist profile
   */
  async updateStylistProfile(profileId: string, profileData: Partial<StylistProfile>): Promise<StylistProfile> {
    try {
      logApiCall('updateStylistProfile', { profileId, fields: Object.keys(profileData) });
      
      const response = await updateItem(directus, 'stylist_profiles', profileId, profileData);
      return response;
    } catch (error) {
      handleApiError(error, 'updateStylistProfile');
      throw error;
    }
  },

  /**
   * Delete a stylist profile
   */
  async deleteStylistProfile(profileId: string): Promise<void> {
    try {
      logApiCall('deleteStylistProfile', { profileId });
      
      await deleteItem(directus, 'stylist_profiles', profileId);
    } catch (error) {
      handleApiError(error, 'deleteStylistProfile');
      throw error;
    }
  },

  /**
   * Get a single stylist profile with user data
   */
  async getPublicStylistProfile(userId: string): Promise<StylistWithUser | null> {
    try {
      logApiCall('getPublicStylistProfile', { userId });

      const profile = await this.getStylistProfile(userId);
      if (!profile) {
        console.log('No stylist profile found for id', userId);
        return null;
      }

      // Resolve the canonical user id
      const resolvedUserId = (profile as any).clerk_user_id || (profile as any).user_id || userId;

      const user = await unifiedUsersApi.getUser(String(resolvedUserId));
      console.log('USER FOUND in getPublicStylistProfile', user);
      if (!user) {
        console.log('No user found for id', resolvedUserId);
        return null;
      }

      // Return a subset of the data for public consumption
      return {
        id: profile.id,
        user_id: profile.user_id,
        business_name: profile.business_name,
        stylist_name: profile.stylist_name,
        business_address: profile.business_address,
        stylist_profile_picture_url: profile.stylist_profile_picture_url,
        cover_image_url: profile.cover_image_url,
        bio: profile.bio,
        specialties: profile.specialties,
        badges: profile.badges,
        ratings: profile.ratings,
        availability: profile.availability,
        social_instagram: profile.social_instagram,
        social_facebook: profile.social_facebook,
        social_website: profile.social_website,
        user: {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          avatar: user.avatar,
          location_city: user.location_city,
          location_country: user.location_country,
        } as UnifiedUser,
      } as StylistWithUser;
    } catch (error) {
      handleApiError(error, 'getPublicStylistProfile');
      return null;
    }
  },

  async getCompleteStylistProfile(userId: string): Promise<StylistWithUser | null> {
    try {
      logApiCall('getCompleteStylistProfile', { userId });

      const profile = await this.getStylistProfile(userId);
      if (!profile) {
        console.log('No stylist profile found for id', userId);
        return null;
      }

      // Resolve the canonical user id
      const resolvedUserId = (profile as any).user_id
        || (profile as any).userId
        || (typeof (profile as any).clerk_user_id === 'string' ? (profile as any).clerk_user_id : undefined)
        || userId;

      // eslint-disable-next-line no-console
      console.debug('[unifiedDirectusApi.getCompleteStylistProfile] resolved ids', { paramUserId: userId, profileUserId: (profile as any).user_id, clerk_user_id: (profile as any).clerk_user_id, resolvedUserId });

      const user = await unifiedUsersApi.getUser(String(resolvedUserId));
      if (!user) {
        console.log('No user found for id', resolvedUserId);
        return null;
      }

      console.log('USER FOUND', user);
      console.log('PROFILE FOUND', profile);

      return {
        ...profile,
        user
      };
    } catch (error) {
      handleApiError(error, 'getCompleteStylistProfile');
      return null;
    }
  }
};

// =====================================================
// CLIENT PROFILES API
// =====================================================

export const clientProfilesApi = {
  /**
   * Get all client profiles with optional filters
   */
  async getClientProfiles(filters?: {
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<ClientProfile[]> {
    try {
      logApiCall('getClientProfiles', filters);

      const query: any = {
        limit: filters?.limit || -1,
        offset: filters?.offset || 0
      };

      if (filters?.search) {
        query.filter = { 
          _or: [
            { user_id: { _icontains: filters.search } }
          ]
        };
      }

      const response = await readItems(directus, 'client_profiles', query);
      return response || [];
    } catch (error) {
      handleApiError(error, 'getClientProfiles');
      return [];
    }
  },

  /**
   * Get a single client profile by user ID
   */
  async getClientProfile(userId: string): Promise<ClientProfile | null> {
    try {
      logApiCall('getClientProfile', { userId });

      const response = await readItems(directus, 'client_profiles', {
        filter: { user_id: { _eq: userId } },
        limit: 1
      });

      return response?.[0] || null;
    } catch (error) {
      handleApiError(error, 'getClientProfile');
      return null;
    }
  },

  /**
   * Create a new client profile
   */
  async createClientProfile(profileData: Omit<ClientProfile, 'created_at' | 'updated_at'>): Promise<ClientProfile> {
    try {
      logApiCall('createClientProfile', { user_id: profileData.user_id });
      
      const response = await createItem(directus, 'client_profiles', profileData);
      return response;
    } catch (error) {
      handleApiError(error, 'createClientProfile');
      throw error;
    }
  },

  /**
   * Update a client profile
   */
  async updateClientProfile(profileId: string, profileData: Partial<ClientProfile>): Promise<ClientProfile> {
    try {
      logApiCall('updateClientProfile', { profileId, fields: Object.keys(profileData) });
      
      const response = await updateItem(directus, 'client_profiles', profileId, profileData);
      return response;
    } catch (error) {
      handleApiError(error, 'updateClientProfile');
      throw error;
    }
  },

  /**
   * Delete a client profile
   */
  async deleteClientProfile(profileId: string): Promise<void> {
    try {
      logApiCall('deleteClientProfile', { profileId });
      
      await deleteItem(directus, 'client_profiles', profileId);
    } catch (error) {
      handleApiError(error, 'deleteClientProfile');
      throw error;
    }
  }
};

// =====================================================
// SEARCH API
// =====================================================

export const searchApi = {
  /**
   * Search stylists with user data
   */
  async searchStylists(filters?: {
    query?: string;
    location?: string;
    specialties?: string[];
    min_rating?: number;
    is_featured?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<StylistWithUser[]> {
    try {
      logApiCall('searchStylists', filters);

      // Get stylist profiles
      const stylistProfiles = await stylistProfilesApi.getStylistProfiles({
        is_featured: filters?.is_featured,
        min_rating: filters?.min_rating,
        specialties: filters?.specialties,
        search: filters?.query,
        limit: filters?.limit,
        offset: filters?.offset
      });

      // Get user data for each stylist
      const stylistsWithUsers: StylistWithUser[] = [];

      if (Array.isArray(stylistProfiles)) {
        for (const profile of stylistProfiles) {
          try {
            const user = await unifiedUsersApi.getUser(profile.user_id);
            if (user) {
              stylistsWithUsers.push({
                ...profile,
                user
              });
            }
          } catch (error) {
            console.warn(`Failed to get user for stylist ${profile.user_id}:`, error);
          }
        }
      } else {
        console.warn('[searchStylists] stylistProfiles was not an array', { stylistProfiles });
      }

      return stylistsWithUsers;
    } catch (error) {
      handleApiError(error, 'searchStylists');
      return [];
    }
  },

  /**
   * Get featured stylists
   */
  async getFeaturedStylists(limit: number = 10): Promise<StylistWithUser[]> {
    try {
      logApiCall('getFeaturedStylists', { limit });

      return await searchApi.searchStylists({
        is_featured: true,
        limit
      });
    } catch (error) {
      handleApiError(error, 'getFeaturedStylists');
      return [];
    }
  }
};

// =====================================================
// MAIN API EXPORT
// =====================================================

export const unifiedDirectusApi = {
  users: unifiedUsersApi,
  stylists: stylistProfilesApi,
  clients: clientProfilesApi,
  search: searchApi
};

export default unifiedDirectusApi;
