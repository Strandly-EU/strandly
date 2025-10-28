import { logger } from '@/utils/logger';

// Service Seeding Utility
// This file contains utilities to seed the database with realistic service data for testing

import { simpleDirectusApi, SimpleService } from '@/lib/simple-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';

export interface ServiceSeedData {
  name: string;
  description: string;
  price: string;
  currency: string;
  price_is_from: boolean;
  duration_minutes: number | null;
  is_active: boolean;
  buffer_time_after: number | null;
  requires_confirmation: boolean;
  display_order: number | null;
}

export const realisticServices: ServiceSeedData[] = [
  {
    name: 'Hair Cut & Style',
    description: 'Professional haircut and styling service with consultation and aftercare advice. Perfect for maintaining your look and keeping your hair healthy.',
    price: '45.00',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: 60,
    is_active: true,
    buffer_time_after: 15,
    requires_confirmation: false,
    display_order: 1
  },
  {
    name: 'Braids Installation',
    description: 'Expert braiding service including cornrows, box braids, and protective styles. All hair types welcome. Includes consultation and styling tips.',
    price: '120.00',
    currency: 'EUR',
    price_is_from: true,
    duration_minutes: 180,
    is_active: true,
    buffer_time_after: 30,
    requires_confirmation: true,
    display_order: 2
  },
  {
    name: 'Hair Coloring',
    description: 'Professional hair coloring service with color consultation, application, and styling. Includes color protection tips and aftercare instructions.',
    price: '80.00',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: 120,
    is_active: true,
    buffer_time_after: 20,
    requires_confirmation: true,
    display_order: 3
  },
  {
    name: 'Hair Treatment',
    description: 'Deep conditioning and treatment service to restore hair health and shine. Customized based on your hair needs and concerns.',
    price: '35.00',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: 45,
    is_active: true,
    buffer_time_after: 10,
    requires_confirmation: false,
    display_order: 4
  },
  {
    name: 'Wedding Hair Styling',
    description: 'Special occasion hair styling for weddings and events. Includes trial session and day-of styling with professional products.',
    price: '150.00',
    currency: 'EUR',
    price_is_from: true,
    duration_minutes: 240,
    is_active: true,
    buffer_time_after: 45,
    requires_confirmation: true,
    display_order: 5
  },
  {
    name: 'Hair Wash & Blow Dry',
    description: 'Professional hair wash and blow dry service with premium products. Perfect for a quick refresh or special occasion preparation.',
    price: '25.00',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: 30,
    is_active: true,
    buffer_time_after: 5,
    requires_confirmation: false,
    display_order: 6
  },
  {
    name: 'Hair Extensions',
    description: 'Professional hair extension installation and maintenance. Various methods available including clip-in, tape-in, and sew-in extensions.',
    price: '200.00',
    currency: 'EUR',
    price_is_from: true,
    duration_minutes: 300,
    is_active: true,
    buffer_time_after: 60,
    requires_confirmation: true,
    display_order: 7
  },
  {
    name: 'Hair Consultation',
    description: 'Comprehensive hair consultation to assess your hair needs and recommend the best treatments and styling options for your hair type.',
    price: '15.00',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: 30,
    is_active: true,
    buffer_time_after: 0,
    requires_confirmation: false,
    display_order: 8
  }
];

export class ServiceSeeder {
  private stylistId: number;

  constructor(stylistId: number) {
    this.stylistId = stylistId;
  }

  async seedServices(): Promise<{ success: boolean; error?: string; services?: SimpleService[] }> {
    try {
      logger.debug('🌱 Seeding services for stylist:', this.stylistId);
      
      const createdServices: SimpleService[] = [];
      
      for (const serviceData of realisticServices) {
        try {
          logger.debug('📝 Creating service:', serviceData.name);
          
          // Try robust API first
          let service: SimpleService | null = null;
          try {
            const result = await robustDirectusApi.createService(serviceData);
            if (result.error) {
              logger.warn('⚠️ Robust API failed, trying simple API:', result.error);
              service = await simpleDirectusApi.createService(serviceData);
            } else {
              service = result.service;
            }
          } catch (error) {
            logger.warn('⚠️ Robust API failed, trying simple API:', error);
            service = await simpleDirectusApi.createService(serviceData);
          }
          
          if (!service) {
            logger.error('❌ Failed to create service:', serviceData.name);
            continue;
          }
          
          logger.debug('✅ Service created:', service.name, service.id);
          
          // Link service to stylist
          try {
            logger.debug('🔗 Linking service to stylist:', service.id, 'to stylist:', this.stylistId);
            const linkResult = await robustDirectusApi.linkServiceToStylist(this.stylistId, service.id);
            if (linkResult.error) {
              logger.warn('⚠️ Failed to link via robust API, trying simple API:', linkResult.error);
              const simpleLinkResult = await simpleDirectusApi.linkServiceToStylist(this.stylistId, service.id);
              if (!simpleLinkResult) {
                throw new Error('Simple API linking also failed');
              }
              logger.debug('✅ Service linked to stylist via simple API');
            } else {
              logger.debug('✅ Service linked to stylist via robust API');
            }
          } catch (error) {
            logger.error('❌ Failed to link service:', service.name, error);
            throw error; // Re-throw to stop the seeding process
          }
          
          createdServices.push(service);
          
          // Small delay to avoid overwhelming the API
          await new Promise(resolve => setTimeout(resolve, 100));
          
        } catch (error) {
          logger.error('❌ Failed to create service:', serviceData.name, error);
        }
      }
      
      logger.debug('🌱 Seeding completed. Created services:', createdServices.length);
      return { success: true, services: createdServices };
      
    } catch (error) {
      logger.error('❌ Service seeding failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async clearServices(): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🧹 Clearing services for stylist:', this.stylistId);
      
      // Get current services
      const services = await simpleDirectusApi.getServices(this.stylistId);
      logger.debug('📋 Found services to delete:', services.length);
      
      // Delete each service
      for (const service of services) {
        try {
          // Find junction record
          const junctions = await simpleDirectusApi.readItems('stylist_profiles_services', {
            filter: { 
              stylist_profiles_id: { _eq: this.stylistId },
              services_id: { _eq: service.id }
            }
          });
          
          // Delete junction record
          for (const junction of junctions) {
            await simpleDirectusApi.unlinkServiceFromStylist(junction.id);
            logger.debug('✅ Unlinked service:', service.name);
          }
          
          // Delete service
          await simpleDirectusApi.deleteService(service.id);
          logger.debug('✅ Deleted service:', service.name);
          
        } catch (error) {
          logger.error('❌ Failed to delete service:', service.name, error);
        }
      }
      
      logger.debug('🧹 Services cleared successfully');
      return { success: true };
      
    } catch (error) {
      logger.error('❌ Failed to clear services:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}

export const createServiceSeeder = (stylistId: number) => new ServiceSeeder(stylistId);
