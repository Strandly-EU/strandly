import { logger } from '@/utils/logger';

/**
 * MIGRATED TO UNIFIED API STRUCTURE
 * =================================
 * 
 * This file now serves as a compatibility layer for the new unified structure.
 * All components should gradually migrate to use unified-directus-api.ts directly.
 */

import { 
  unifiedDirectusApi, 
  type StylistWithUser, 
  type UnifiedUser,
  type StylistProfile,
  type ClientProfile 
} from './unified-directus-api';

// =====================================================
// TYPE COMPATIBILITY
// =====================================================

// Re-export unified types for backward compatibility
export type PwaStylist = StylistWithUser;
export type PwaUser = UnifiedUser;
export type PwaStylistProfile = StylistProfile;
export type PwaClientProfile = ClientProfile;

export type PwaSkill = {
  id: number;
  name: string;
  description?: string;
};

export type Service = {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration: number;
  service_category?: string;
  tags?: string[];
  is_popular?: boolean;
  display_order?: number;
  price_is_from?: boolean;
  requires_confirmation?: boolean;
  buffer_time_after?: number;
  duration_minutes?: number;
};

// =====================================================
// COMPATIBILITY API LAYER
// =====================================================

/**
 * Compatibility layer that maps old API calls to new unified API
 * This allows existing components to work while we migrate them
 */
export const directusApi = {
  /**
   * Fetch all stylists - now uses unified API
   */
  async fetchStylists(): Promise<PwaStylist[]> {
    logger.debug('🔄 Migrating fetchStylists to unified API...');
    try {
      const response = await unifiedDirectusApi.search.searchStylists({
        limit: 50
      });
      // Explicitly type to avoid TypeScript inference issues
      const stylists: any[] = response.data || [];
      logger.debug(`✅ Fetched ${stylists.length} stylists from unified API`);
      
      // Transform SimpleStylist[] to StylistWithUser[] by adding user property
      const stylistsWithUser: StylistWithUser[] = stylists.map((stylist: any): StylistWithUser => ({
        ...stylist,
        user: {
          id: stylist.clerk_user_id || stylist.user_id?.toString() || stylist.id?.toString() || '',
          first_name: stylist.first_name || '',
          last_name: stylist.last_name || '',
          email: stylist.business_email || stylist.clerk_user_id || '',
          avatar: stylist.stylist_profile_picture_url || stylist.cover_image || null,
          location_city: stylist.location_city || '',
          location_address: stylist.business_address || stylist.location_address || '',
          location_country: stylist.location_country || '',
          location_latitude: stylist.location_latitude || null,
          location_longitude: stylist.location_longitude || null,
          bio: stylist.bio || ''
        }
      }));
      
      return stylistsWithUser;
    } catch (error) {
      logger.error('❌ Failed to fetch stylists from unified API:', error);
      // Fallback to empty array
      return [];
    }
  },

  /**
   * Fetch single stylist - now uses unified API
   */
  async fetchStylist(id: string): Promise<PwaStylist | null> {
    logger.debug(`🔄 Migrating fetchStylist(${id}) to unified API...`);
    try {
      // Accept multiple identifier types; unified API handles resolution
      const response = await unifiedDirectusApi.stylists.getPublicStylistProfile(String(id));
      if (response && response.data) {
        logger.debug(`✅ Fetched stylist ${id} from unified API`);
        const stylist: any = response.data;
        
        // Transform SimpleStylist to StylistWithUser by adding user property
        const stylistWithUser: StylistWithUser = {
          ...stylist,
          user: {
            id: stylist.clerk_user_id || stylist.user_id?.toString() || stylist.id?.toString() || '',
            first_name: stylist.first_name || '',
            last_name: stylist.last_name || '',
            email: stylist.business_email || stylist.clerk_user_id || '',
            avatar: stylist.stylist_profile_picture_url || stylist.cover_image || null,
            location_city: stylist.location_city || '',
            location_address: stylist.business_address || stylist.location_address || '',
            location_country: stylist.location_country || '',
            location_latitude: stylist.location_latitude || null,
            location_longitude: stylist.location_longitude || null,
            bio: stylist.bio || ''
          }
        };
        
        return stylistWithUser;
      }
      return null;
    } catch (error) {
      logger.error(`❌ Failed to fetch stylist ${id} from unified API:`, error);
      return null;
    }
  },

  /**
   * Fetch featured stylists - now uses unified API
   */
  async fetchFeaturedStylists(): Promise<PwaStylist[]> {
    logger.debug('🔄 Migrating fetchFeaturedStylists to unified API...');
    try {
      const response = await unifiedDirectusApi.search.getFeaturedStylists(10);
      // Explicitly type to avoid TypeScript inference issues
      const featuredStylists: any[] = response.data || [];
      logger.debug(`✅ Fetched ${featuredStylists.length} featured stylists from unified API`);
      
      // Transform SimpleStylist[] to StylistWithUser[] by adding user property
      const featuredStylistsWithUser: StylistWithUser[] = featuredStylists.map((stylist: any): StylistWithUser => ({
        ...stylist,
        user: {
          id: stylist.clerk_user_id || stylist.user_id?.toString() || stylist.id?.toString() || '',
          first_name: stylist.first_name || '',
          last_name: stylist.last_name || '',
          email: stylist.business_email || stylist.clerk_user_id || '',
          avatar: stylist.stylist_profile_picture_url || stylist.cover_image || null,
          location_city: stylist.location_city || '',
          location_address: stylist.business_address || stylist.location_address || '',
          location_country: stylist.location_country || '',
          location_latitude: stylist.location_latitude || null,
          location_longitude: stylist.location_longitude || null,
          bio: stylist.bio || ''
        }
      }));
      
      return featuredStylistsWithUser;
    } catch (error) {
      logger.error('❌ Failed to fetch featured stylists from unified API:', error);
      return [];
    }
  },

  /**
   * Fetch services - now uses unified API
   */
  async fetchServices(stylistId: string): Promise<any[]> {
    logger.debug(`🔄 Migrating fetchServices(${stylistId}) to unified API...`);
    try {
      // unifiedDirectusApi inherits getServices from simpleDirectusApi
      const services = await unifiedDirectusApi.getServices(parseInt(stylistId, 10));
      logger.debug(`✅ Fetched ${services.length} services for stylist ${stylistId} from unified API`);
      return services;
    } catch (error) {
      logger.error(`❌ Failed to fetch services for stylist ${stylistId} from unified API:`, error);
      return [];
    }
  },

  /**
   * Fetch reviews - TODO: Implement in unified API
   */
  async fetchReviews(stylistId: string): Promise<any[]> {
    logger.debug(`🔄 fetchReviews(${stylistId}) - TODO: Implement in unified API`);
    // TODO: Implement reviews in unified API
    return [];
  },

  /**
   * Fetch skills by IDs - TODO: Implement in unified API
   */
  async fetchSkillsByIds(skillIds: number[]): Promise<any[]> {
    logger.debug(`🔄 fetchSkillsByIds(${skillIds}) - TODO: Implement in unified API`);
    // TODO: Implement skills in unified API
    return [];
  },

  /**
   * Fetch all services - TODO: Implement in unified API
   */
  async fetchAllServices(): Promise<any[]> {
    logger.debug('🔄 fetchAllServices - TODO: Implement in unified API');
    // TODO: Implement services in unified API
    return [];
  },

  /**
   * Fetch stylist services - TODO: Implement in unified API
   */
  async fetchStylistServices(stylistId: string): Promise<any[]> {
    logger.debug(`🔄 fetchStylistServices(${stylistId}) - TODO: Implement in unified API`);
    // TODO: Implement stylist services in unified API
    return [];
  }
};

// =====================================================
// MIGRATION HELPERS
// =====================================================

/**
 * Helper function to transform unified data to legacy format
 * This helps with gradual migration
 */
export const transformUnifiedToLegacy = (stylist: StylistWithUser): any => {
  return {
    id: stylist.user.id,
    name: stylist.business_name || `${stylist.user.first_name} ${stylist.user.last_name}`,
    first_name: stylist.user.first_name,
    last_name: stylist.user.last_name,
    profile: {
      id: stylist.user.id,
      first_name: stylist.user.first_name || '',
      last_name: stylist.user.last_name || '',
      email: stylist.user.email,
      avatar: stylist.user.avatar
    },
    location_city: stylist.user.location_city,
    location_address: stylist.user.location_address,
    location_country: stylist.user.location_country,
    location_latitude: stylist.user.location_latitude,
    location_longitude: stylist.user.location_longitude,
    rating: stylist.ratings,
    image: stylist.user.avatar,
    profile_image: stylist.user.avatar,
    cover_image: stylist.user.avatar,
    bio: stylist.user.bio,
    badges: [],
    ratings: stylist.ratings,
    social_whatsapp: stylist.social_links?.whatsapp,
    booking_url: '',
    social_website: stylist.social_links?.website,
    social_instagram: stylist.social_links?.instagram,
    social_facebook: stylist.social_links?.facebook,
    availability: stylist.availability,
    portfolio: [],
    skills: stylist.specialties?.map((specialty: any, index: number) => ({
      id: index,
      stylists_id: stylist.id,
      services_id: {
        name: specialty,
        description: '',
        price: '0'
      }
    })) || [],
    clerk_user_id: stylist.user.id,
    email: stylist.user.email,
    role: 'stylist',
    is_featured: stylist.is_featured
  };
};

// =====================================================
// MIGRATION STATUS
// =====================================================

/**
 * Check migration status and log warnings for deprecated usage
 */
export const checkMigrationStatus = () => {
  logger.warn(`
🔄 MIGRATION IN PROGRESS
========================

The app is being migrated to use the unified API structure:
- user_profiles (single source of truth)
- stylist_profiles (stylist business data)  
- client_profiles (client data)

Current status:
✅ Core stylist data migrated
⏳ Services, reviews, and skills pending
⏳ All components need to be updated

Next steps:
1. Update components to use unifiedDirectusApi directly
2. Implement missing services/reviews/skills in unified API
3. Remove this compatibility layer

For new development, use:
import { unifiedDirectusApi } from './unified-directus-api';
  `);
};

// Initialize migration status check
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  checkMigrationStatus();
}