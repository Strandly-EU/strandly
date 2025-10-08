/**
 * UNIFIED DIRECTUS API CLIENT
 * ==========================
 * 
 * This module provides a unified API client for the new user structure:
 * - user_profiles (single source of truth)
 * - stylist_profiles (stylist business data)
 * - client_profiles (client data)
 * 
 * Replaces the fragmented directus.ts with a clean, type-safe interface.
 */

import { createDirectus, rest, staticToken, readItems, createItem, updateItem, deleteItem, type DirectusClient } from '@directus/sdk';

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export interface UnifiedUser {
  id: string;                    // Clerk user ID (UUID)
  email: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string;
  user_type: 'stylist' | 'client';
  status: 'active' | 'inactive' | 'suspended';
  bio?: string;
  location_address?: string;
  location_city?: string;
  location_country?: string;
  location_latitude?: number;
  location_longitude?: number;
  created_at: string;
  updated_at: string;
  last_login?: string;
  is_verified: boolean;
  metadata?: any;
}

export interface StylistProfile {
  id: number;
  user_id: string;               // References user_profiles.id
  business_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  years_experience?: number;
  specialties?: string[];
  is_featured: boolean;
  ratings: number;
  total_reviews: number;
  availability?: any;
  social_links?: {
    instagram?: string;
    tiktok?: string;
    facebook?: string;
    whatsapp?: string;
    website?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface ClientProfile {
  id: number;
  user_id: string;               // References user_profiles.id
  preferences?: {
    phone_number?: string;
    profile_picture?: string;
    bio?: string;
    hair_type?: string;
    preferred_stylists?: string[];
    [key: string]: any;
  };
  booking_history?: {
    total_bookings: number;
    last_booking?: string;
    favorite_stylists?: string[];
    [key: string]: any;
  };
  created_at: string;
  updated_at: string;
}

export interface StylistWithUser extends StylistProfile {
  user: UnifiedUser;
}

export interface ClientWithUser extends ClientProfile {
  user: UnifiedUser;
}

// =====================================================
// API CLIENT SETUP
// =====================================================

// Define schema types for our collections
interface Schema {
  stylist_profiles: any;
  client_profiles: any;
  profiles: any;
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

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

const handleApiError = (error: any, operation: string) => {
  console.error(`❌ ${operation} failed:`, error);
  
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

export const profilesApi = {
  /**
   * Get all profiles with optional filters
   */
  async getProfiles(filters?: {
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<any[]> {
    try {
      logApiCall('getProfiles', filters);
      
      const query: any = {
        limit: filters?.limit || -1,
        offset: filters?.offset || 0
      };
      
      if (filters?.search) {
        query.filter = { 
          _or: [
            { first_name: { _icontains: filters.search } },
            { last_name: { _icontains: filters.search } }
          ]
        };
      }
      
      const response = await readItems(directus, 'profiles', query);
      return response || [];
    } catch (error) {
      handleApiError(error, 'getProfiles');
      return [];
    }
  },

  /**
   * Get a single user by ID
   */
  async getProfileByUserId(userId: string): Promise<any | null> {
    try {
      logApiCall('getProfileByUserId', { userId });
      
      const response = await readItems(directus, 'profiles', {
        filter: { user_id: { _eq: userId } },
        limit: 1
      });
      
      return response?.[0] || null;
    } catch (error) {
      handleApiError(error, 'getProfileByUserId');
      return null;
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
      
      if (filters?.is_featured !== undefined) {
        query.filter = { ...query.filter, is_featured: { _eq: filters.is_featured } };
      }
      
      if (filters?.min_rating) {
        query.filter = { ...query.filter, ratings: { _gte: filters.min_rating } };
      }
      
      if (filters?.specialties?.length) {
        query.filter = { ...query.filter, specialties: { _contains: filters.specialties } };
      }
      
      if (filters?.location) {
        query.filter = { ...query.filter, business_address: { _icontains: filters.location } };
      }
      
      if (filters?.search) {
        query.filter = { 
          ...query.filter, 
          _or: [
            { business_name: { _icontains: filters.search } },
            { specialties: { _contains: [filters.search] } }
          ]
        };
      }
      
      const response = await readItems(directus, 'stylist_profiles', query);
      return response || [];
    } catch (error) {
      handleApiError(error, 'getStylistProfiles');
      return [];
    }
  },

  /**
   * Get stylist profile by user ID
   */
  async getStylistProfile(userId: string): Promise<StylistProfile | null> {
    try {
      logApiCall('getStylistProfile', { userId });
      
      const response = await readItems(directus, 'stylist_profiles', {
        filter: { user_id: { _eq: userId } },
        limit: 1
      });
      
      return response?.[0] || null;
    } catch (error) {
      handleApiError(error, 'getStylistProfile');
      return null;
    }
  },

  /**
   * Get stylist with user data
   */
  async getStylistWithUser(userId: string): Promise<StylistWithUser | null> {
    try {
      logApiCall('getStylistWithUser', { userId });
      
      // Get stylist profile
      const stylistProfile = await this.getStylistProfile(userId);
      if (!stylistProfile) return null;
      
      // Get user data from profiles collection (which actually works)
      const profileQuery = {
        filter: { user_id: { _eq: stylistProfile.user_id } }
      };
      const profiles = await readItems(directus, 'profiles', profileQuery);
      const profile = profiles?.[0];
      
      if (!profile) return null;
      
      // Map profile data to user format
      const user = {
        id: profile.user_id,
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: '', // Not available in profiles
        phone_number: profile.phone_number,
        profile_picture: profile.profile_picture,
        bio: profile.bio,
        user_type: 'stylist' as const,
        created_at: profile.date_created,
        updated_at: profile.date_updated
      };
      
      return {
        ...stylistProfile,
        user
      };
    } catch (error) {
      handleApiError(error, 'getStylistWithUser');
      return null;
    }
  },

  /**
   * Create a new stylist profile
   */
  async createStylistProfile(profileData: Omit<StylistProfile, 'id' | 'created_at' | 'updated_at'>): Promise<StylistProfile> {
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
   * Update an existing stylist profile
   */
  async updateStylistProfile(id: number, profileData: Partial<StylistProfile>): Promise<StylistProfile> {
    try {
      logApiCall('updateStylistProfile', { id, fields: Object.keys(profileData) });
      
      const response = await updateItem(directus, 'stylist_profiles', id, profileData);
      
      return response;
    } catch (error) {
      handleApiError(error, 'updateStylistProfile');
      throw error;
    }
  },

  /**
   * Delete a stylist profile
   */
  async deleteStylistProfile(id: number): Promise<boolean> {
    try {
      logApiCall('deleteStylistProfile', { id });
      
      await deleteItem(directus, 'stylist_profiles', id);
      return true;
    } catch (error) {
      handleApiError(error, 'deleteStylistProfile');
      return false;
    }
  }
};

// =====================================================
// CLIENT PROFILES API
// =====================================================

export const clientProfilesApi = {
  /**
   * Get all client profiles
   */
  async getClientProfiles(filters?: {
    limit?: number;
    offset?: number;
  }): Promise<ClientProfile[]> {
    try {
      logApiCall('getClientProfiles', filters);
      
      const query: any = {
        limit: filters?.limit || -1,
        offset: filters?.offset || 0
      };
      
      const response = await readItems(directus, 'client_profiles', query);
      return response || [];
    } catch (error) {
      handleApiError(error, 'getClientProfiles');
      return [];
    }
  },

  /**
   * Get client profile by user ID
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
   * Get client with user data
   */
  async getClientWithUser(userId: string): Promise<ClientWithUser | null> {
    try {
      logApiCall('getClientWithUser', { userId });
      
      const clientProfile = await this.getClientProfile(userId);
      if (!clientProfile) return null;
      
      // Get user data from profiles collection
      const profile = await profilesApi.getProfileByUserId(clientProfile.user_id);
      if (!profile) return null;
      
      // Map profile data to user format
      const user = {
        id: profile.user_id,
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: '', // Not available in profiles
        phone_number: profile.phone_number,
        profile_picture: profile.profile_picture,
        bio: profile.bio,
        user_type: 'client' as const,
        created_at: profile.date_created,
        updated_at: profile.date_updated
      };
      
      if (!clientProfile || !user) {
        return null;
      }
      
      return {
        ...clientProfile,
        user
      };
    } catch (error) {
      handleApiError(error, 'getClientWithUser');
      return null;
    }
  },

  /**
   * Create a new client profile
   */
  async createClientProfile(profileData: Omit<ClientProfile, 'id' | 'created_at' | 'updated_at'>): Promise<ClientProfile> {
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
   * Update an existing client profile
   */
  async updateClientProfile(id: number, profileData: Partial<ClientProfile>): Promise<ClientProfile> {
    try {
      logApiCall('updateClientProfile', { id, fields: Object.keys(profileData) });
      
      const response = await updateItem(directus, 'client_profiles', id, profileData);
      
      return response;
    } catch (error) {
      handleApiError(error, 'updateClientProfile');
      throw error;
    }
  },

  /**
   * Delete a client profile
   */
  async deleteClientProfile(id: number): Promise<boolean> {
    try {
      logApiCall('deleteClientProfile', { id });
      
      await deleteItem(directus, 'client_profiles', id);
      return true;
    } catch (error) {
      handleApiError(error, 'deleteClientProfile');
      return false;
    }
  }
};

// =====================================================
// SEARCH & DISCOVERY API
// =====================================================

export const searchApi = {
  /**
   * Search stylists with advanced filters
   */
  async searchStylists(filters: {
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
      
      // Get stylist profiles directly (they already have user_id)
      const stylistProfiles = await stylistProfilesApi.getStylistProfiles(filters);
      
      // For each stylist profile, get the user data from profiles collection
      const stylistsWithUsers: StylistWithUser[] = [];
      
      for (const stylist of stylistProfiles) {
        try {
          // Get user data from profiles collection
          const profileQuery = {
            filter: { user_id: { _eq: stylist.user_id } }
          };
          const profiles = await readItems(directus, 'profiles', profileQuery);
          const profile = profiles?.[0];
          
          if (profile) {
            // Map profile data to user format
            const user = {
              id: profile.user_id,
              first_name: profile.first_name,
              last_name: profile.last_name,
              email: '', // Not available in profiles
              phone_number: profile.phone_number,
              profile_picture: profile.profile_picture,
              bio: profile.bio,
              user_type: 'stylist' as const,
              created_at: profile.date_created,
              updated_at: profile.date_updated
            };
            
            stylistsWithUsers.push({
              ...stylist,
              user
            });
          }
        } catch (error) {
          console.warn(`Failed to get user data for stylist ${stylist.user_id}:`, error);
        }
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
  async getFeaturedStylists(limit: number = 6): Promise<StylistWithUser[]> {
    try {
      logApiCall('getFeaturedStylists', { limit });
      
      return await this.searchStylists({
        is_featured: true,
        limit
      });
    } catch (error) {
      handleApiError(error, 'getFeaturedStylists');
      return [];
    }
  },

  /**
   * Get stylists by location
   */
  async getStylistsByLocation(location: string, limit: number = 20): Promise<StylistWithUser[]> {
    try {
      logApiCall('getStylistsByLocation', { location, limit });
      
      return await this.searchStylists({
        location,
        limit
      });
    } catch (error) {
      handleApiError(error, 'getStylistsByLocation');
      return [];
    }
  }
};

// =====================================================
// UNIFIED API EXPORT
// =====================================================

export const unifiedDirectusApi = {
  profiles: profilesApi,
  stylists: stylistProfilesApi,
  clients: clientProfilesApi,
  search: searchApi
};

// =====================================================
// LEGACY COMPATIBILITY
// =====================================================

/**
 * Legacy compatibility functions for existing code
 * These will be deprecated once all components are updated
 */

export const fetchStylists = async (filters?: any) => {
  console.warn('⚠️  fetchStylists is deprecated. Use unifiedDirectusApi.search.searchStylists instead.');
  return await searchApi.searchStylists(filters || {});
};

export const fetchStylist = async (id: string) => {
  console.warn('⚠️  fetchStylist is deprecated. Use unifiedDirectusApi.stylists.getStylistWithUser instead.');
  return await stylistProfilesApi.getStylistWithUser(id);
};

export const fetchFeaturedStylists = async (limit: number = 6) => {
  console.warn('⚠️  fetchFeaturedStylists is deprecated. Use unifiedDirectusApi.search.getFeaturedStylists instead.');
  return await searchApi.getFeaturedStylists(limit);
};

// Export types for backward compatibility
export type { UnifiedUser as PwaStylist };
export type { StylistProfile as PwaStylistProfile };
export type { ClientProfile as PwaClientProfile };