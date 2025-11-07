import { logger } from '@/utils/logger';

/**
 * Service Linking Manager
 * 
 * This module handles the proper linking of services to stylist profiles
 * and ensures all service details are accessible for both stylists and clients.
 */

import { simpleDirectusApi } from './simple-directus-api';
import { robustDirectusApi } from './robust-directus-api';

export interface ServiceWithStylist {
  id: number;
  name: string;
  description: string;
  price: number | string | null | undefined;
  duration_minutes: number;
  currency: string;
  is_active: boolean;
  buffer_time_after?: number;
  requires_confirmation: boolean;
  price_is_from: boolean;
  display_order?: number;
  cover?: any;
  service_category?: string;
  difficulty_level?: string;
  tags?: string[];
  notes?: string;
  // Stylist information
  stylist: {
    id: number;
    first_name: string;
    last_name: string;
    business_name?: string;
    headline: string;
    bio: string;
    location_address: string;
    phone_number?: string;
    social_instagram?: string;
    social_website?: string;
    ratings: number;
    total_reviews: number;
    is_verified: boolean;
    years_experience?: number;
  };
  // Linking information
  linked_at: string;
  is_linked: boolean;
}

export class ServiceLinkingManager {
  /**
   * Link a service to a stylist profile
   */
  static async linkServiceToStylist(
    stylistId: number | string, 
    serviceId: number
  ): Promise<{ success: boolean; error?: string; linkId?: number }> {
    try {
      logger.debug('🔗 Linking service to stylist:', { stylistId, serviceId });
      
      // Handle fallback stylist IDs
      if (typeof stylistId === 'string' && stylistId.startsWith('fallback_stylist_')) {
        logger.warn('⚠️ Cannot link service to fallback stylist. Please complete your profile first.');
        return { success: false, error: 'Please complete your stylist profile before linking services' };
      }
      
      // First, verify the service exists
      const service = await simpleDirectusApi.getServiceById(serviceId);
      if (!service) {
        return { success: false, error: 'Service not found' };
      }
      
      // Verify the stylist exists
      const stylist = await simpleDirectusApi.getStylistById(String(stylistId));
      if (!stylist) {
        return { success: false, error: 'Stylist not found' };
      }
      
      // Create the link using the robust API
      const linkResult = await robustDirectusApi.linkServiceToStylist(Number(stylistId), serviceId);
      
      if (linkResult.junction && !linkResult.error) {
        logger.debug('✅ Service successfully linked to stylist');
        return { success: true, linkId: linkResult.junction.id };
      } else {
        logger.error('❌ Failed to link service:', linkResult.error || 'Unknown error');
        return { success: false, error: linkResult.error || 'Failed to link service' };
      }
    } catch (error: any) {
      logger.error('❌ Error linking service to stylist:', error);
      return { success: false, error: error.message || 'Unknown error' };
    }
  }

  /**
   * Unlink a service from a stylist profile
   */
  static async unlinkServiceFromStylist(
    stylistId: number | string, 
    serviceId: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🔓 Unlinking service from stylist:', { stylistId, serviceId });
      
      // Handle fallback stylist IDs
      if (typeof stylistId === 'string' && stylistId.startsWith('fallback_stylist_')) {
        logger.warn('⚠️ Cannot unlink service from fallback stylist.');
        return { success: false, error: 'Please complete your stylist profile first' };
      }
      
      // Find the junction table entry
      const junctions = await simpleDirectusApi.getJunctionEntries(Number(stylistId), serviceId);
      
      if (junctions.length === 0) {
        return { success: false, error: 'Service not linked to stylist' };
      }
      
      // Delete all junction entries
      for (const junction of junctions) {
        await simpleDirectusApi.deleteJunctionEntry(junction.id);
      }
      
      logger.debug('✅ Service successfully unlinked from stylist');
      return { success: true };
    } catch (error: any) {
      logger.error('❌ Error unlinking service from stylist:', error);
      return { success: false, error: error.message || 'Unknown error' };
    }
  }

  /**
   * Get all services linked to a stylist with complete details
   */
  static async getStylistServicesWithDetails(
    stylistId: number | string
  ): Promise<ServiceWithStylist[]> {
    try {
      logger.debug('📋 Fetching stylist services with details:', stylistId);
      
      // Validate stylist ID
      const numericId = typeof stylistId === 'string' ? parseInt(stylistId, 10) : stylistId;
      if (!numericId || numericId === 0 || isNaN(numericId)) {
        logger.warn('⚠️ Invalid stylist ID:', stylistId);
        return [];
      }
      
      // Handle fallback stylist IDs
      if (typeof stylistId === 'string' && stylistId.startsWith('fallback_stylist_')) {
        logger.warn('⚠️ Cannot fetch services for fallback stylist.');
        return [];
      }
      
      // Get the stylist profile
      const stylistProfileData = await simpleDirectusApi.getStylistById(String(stylistId));
      if (!stylistProfileData || !stylistProfileData.stylist) {
        logger.error('❌ Stylist profile not found:', stylistId);
        // Don't throw error, just return empty array to prevent UI breaking
        return [];
      }

      const stylistProfile = stylistProfileData.stylist;
      logger.debug('📋 Stylist profile found:', { id: stylistProfile.id, name: stylistProfile.first_name });

      // Try multiple methods to get services
      let services: any[] = [];
      
      // Method 1: Use robustDirectusApi.getServices
      try {
        const servicesResult = await robustDirectusApi.getServices(Number(stylistId));
        services = servicesResult?.services || [];
        logger.debug('📋 Services from robustDirectusApi:', services.length);
      } catch (error) {
        logger.warn('⚠️ robustDirectusApi.getServices failed, trying simpleDirectusApi:', error);
      }
      
      // Method 2: Fallback to simpleDirectusApi.getServices if robust failed
      if (services.length === 0) {
        try {
          services = await simpleDirectusApi.getServices(Number(stylistId));
          logger.debug('📋 Services from simpleDirectusApi:', services.length);
        } catch (error) {
          logger.error('❌ simpleDirectusApi.getServices also failed:', error);
        }
      }
      
      // Filter out null/undefined services and ensure we have valid data
      services = services.filter((service: any) => service && service.id);
      logger.debug('📋 Filtered services:', services.length);
      logger.debug('📋 Services data:', services);
      
      // Combine service data with stylist information
      const servicesWithStylist: ServiceWithStylist[] = services.map((service: any) => {
        // Ensure required fields have defaults
        const serviceData = {
          id: service.id,
          name: service.name || 'Unnamed Service',
          description: service.description || '',
          price: service.price || service.price_amount || 0,
          duration_minutes: service.duration_minutes || service.duration || 60,
          currency: service.currency || 'EUR',
          is_active: service.is_active !== false,
          buffer_time_after: service.buffer_time_after || 15,
          requires_confirmation: service.requires_confirmation || false,
          price_is_from: service.price_is_from || false,
          display_order: service.display_order,
          cover: service.cover,
          service_category: service.service_category || service.category,
          difficulty_level: service.difficulty_level,
          tags: Array.isArray(service.tags) ? service.tags : (service.tags ? [service.tags] : []),
          notes: service.notes,
          stylist: {
            id: stylistProfile.id,
            first_name: stylistProfile.first_name || '',
            last_name: stylistProfile.last_name || '',
            business_name: stylistProfile.business_name,
            headline: stylistProfile.headline || '',
            bio: stylistProfile.bio || '',
            location_address: stylistProfile.business_address || stylistProfile.location_city || '',
            phone_number: stylistProfile.phone_number,
            social_instagram: stylistProfile.social_instagram,
            social_website: stylistProfile.social_website,
            ratings: stylistProfile.ratings || 0,
            total_reviews: stylistProfile.total_reviews || 0,
            is_verified: stylistProfile.is_verified || false,
            years_experience: stylistProfile.years_experience
          },
          linked_at: service.date_created || new Date().toISOString(),
          is_linked: true
        };
        
        return serviceData;
      });
      
      logger.debug(`✅ Found ${servicesWithStylist.length} services for stylist ${stylistId}`);
      return servicesWithStylist;
    } catch (error: any) {
      logger.error('❌ Error fetching stylist services with details:', error);
      logger.error('❌ Error stack:', error.stack);
      logger.error('❌ Stylist ID:', stylistId);
      return [];
    }
  }

  /**
   * Get all services available for linking (templates and custom services)
   */
  static async getAvailableServicesForLinking(): Promise<any[]> {
    try {
      logger.debug('📋 Fetching available services for linking');
      
      // Get all services
      const allServices = await simpleDirectusApi.getAllServices();
      
      // Filter out services that are already linked to many stylists
      // (templates should be linkable to multiple stylists)
      const availableServices = allServices.filter(service => 
        service.name && service.is_active !== false
      );
      
      logger.debug(`✅ Found ${availableServices.length} available services`);
      return availableServices;
    } catch (error: any) {
      logger.error('❌ Error fetching available services:', error);
      return [];
    }
  }

  /**
   * Create a custom service and link it to a stylist
   */
  static async createAndLinkService(
    stylistId: number | string,
    serviceData: {
      name: string;
      description: string;
      price: number;
      duration_minutes: number;
      currency?: string;
      service_category?: string;
      difficulty_level?: string;
      tags?: string[];
      notes?: string;
      is_active?: boolean;
    }
  ): Promise<{ success: boolean; serviceId?: number; error?: string }> {
    try {
      logger.debug('🆕 Creating and linking custom service:', serviceData);
      
      // Handle fallback stylist IDs
      if (typeof stylistId === 'string' && stylistId.startsWith('fallback_stylist_')) {
        logger.warn('⚠️ Cannot create service for fallback stylist.');
        return { success: false, error: 'Please complete your stylist profile before creating services' };
      }
      
      // Create the service
      const service = await simpleDirectusApi.createService({
        ...serviceData,
        currency: serviceData.currency || 'EUR',
        is_active: serviceData.is_active !== false,
        requires_confirmation: false,
        price_is_from: false,
        buffer_time_after: 15 // Default 15 minutes buffer
      });
      
      if (!service) {
        return { success: false, error: 'Failed to create service' };
      }
      
      // Link the service to the stylist
      const linkResult = await this.linkServiceToStylist(stylistId, service.id);
      
      if (linkResult.success) {
        logger.debug('✅ Custom service created and linked successfully');
        return { success: true, serviceId: service.id };
      } else {
        // If linking fails, we should clean up the created service
        await simpleDirectusApi.deleteService(service.id);
        return { success: false, error: linkResult.error };
      }
    } catch (error: any) {
      logger.error('❌ Error creating and linking service:', error);
      return { success: false, error: error.message || 'Unknown error' };
    }
  }

  /**
   * Update a service and ensure it remains linked
   */
  static async updateLinkedService(
    serviceId: number,
    updates: Partial<{
      name: string;
      description: string;
      price: number;
      duration_minutes: number;
      service_category: string;
      difficulty_level: string;
      tags: string[];
      notes: string;
      is_active: boolean;
    }>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🔄 Updating linked service:', { serviceId, updates });
      
      // Update the service
      const updatedService = await simpleDirectusApi.updateService(serviceId, updates);
      
      if (updatedService) {
        logger.debug('✅ Service updated successfully');
        return { success: true };
      } else {
        return { success: false, error: 'Failed to update service' };
      }
    } catch (error: any) {
      logger.error('❌ Error updating service:', error);
      return { success: false, error: error.message || 'Unknown error' };
    }
  }

  /**
   * Delete a service and unlink it from all stylists
   */
  static async deleteServiceAndUnlink(
    serviceId: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🗑️ Deleting service and unlinking:', serviceId);
      
      // First, unlink from all stylists
      const allJunctions = await simpleDirectusApi.getServiceJunctionEntries(serviceId);
      
      for (const junction of allJunctions) {
        await simpleDirectusApi.deleteJunctionEntry(junction.id);
      }
      
      // Then delete the service
      const deleted = await simpleDirectusApi.deleteService(serviceId);
      
      if (deleted) {
        logger.debug('✅ Service deleted and unlinked successfully');
        return { success: true };
      } else {
        return { success: false, error: 'Failed to delete service' };
      }
    } catch (error: any) {
      logger.error('❌ Error deleting service:', error);
      return { success: false, error: error.message || 'Unknown error' };
    }
  }
}
