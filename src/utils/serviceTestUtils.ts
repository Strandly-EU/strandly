import { logger } from '@/utils/logger';

// Service Test Utilities
// This file contains utilities to test and debug service management functionality

import { simpleDirectusApi, SimpleService } from '@/lib/simple-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';

export interface ServiceTestData {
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

export const mockServices: ServiceTestData[] = [
  {
    name: 'Hair Cut & Style',
    description: 'Professional haircut and styling service with consultation and aftercare advice. Perfect for maintaining your look.',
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
    description: 'Expert braiding service including cornrows, box braids, and protective styles. All hair types welcome.',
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
    description: 'Professional hair coloring service with color consultation, application, and styling. Includes color protection tips.',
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
    description: 'Deep conditioning and treatment service to restore hair health and shine. Customized based on hair needs.',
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
    description: 'Special occasion hair styling for weddings and events. Includes trial session and day-of styling.',
    price: '150.00',
    currency: 'EUR',
    price_is_from: true,
    duration_minutes: 240,
    is_active: true,
    buffer_time_after: 45,
    requires_confirmation: true,
    display_order: 5
  }
];

export class ServiceTestManager {
  private stylistId: number;

  constructor(stylistId: number) {
    this.stylistId = stylistId;
  }

  async testServiceCreation(): Promise<{ success: boolean; error?: string; serviceId?: number }> {
    try {
      logger.debug('🧪 Testing service creation for stylist:', this.stylistId);
      
      const testService = mockServices[0];
      logger.debug('📝 Creating test service:', testService);

      // Test robust API first
      try {
        const result = await robustDirectusApi.createService(testService);
        if (result.error) {
          logger.warn('⚠️ Robust API failed, testing simple API:', result.error);
          const service = await simpleDirectusApi.createService(testService);
          if (!service) {
            throw new Error('Simple API also failed to create service');
          }
          logger.debug('✅ Service created via simple API:', service.id);
          return { success: true, serviceId: service.id };
        }
        
        logger.debug('✅ Service created via robust API:', result.service?.id);
        
        // Link service to stylist
        if (result.service) {
          const linkResult = await robustDirectusApi.linkServiceToStylist(this.stylistId, result.service.id);
          if (linkResult.error) {
            logger.warn('⚠️ Failed to link via robust API, trying simple API');
            await simpleDirectusApi.linkServiceToStylist(this.stylistId, result.service.id);
          }
          logger.debug('✅ Service linked successfully');
        }
        
        return { success: true, serviceId: result.service?.id };
      } catch (error) {
        logger.warn('⚠️ Robust API failed, testing simple API:', error);
        const service = await simpleDirectusApi.createService(testService);
        if (!service) {
          throw new Error('Both APIs failed to create service');
        }
        
        await simpleDirectusApi.linkServiceToStylist(this.stylistId, service.id);
        logger.debug('✅ Service created and linked via simple API:', service.id);
        return { success: true, serviceId: service.id };
      }
    } catch (error) {
      logger.error('❌ Service creation test failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async testServiceRetrieval(): Promise<{ success: boolean; error?: string; services?: SimpleService[] }> {
    try {
      logger.debug('🧪 Testing service retrieval for stylist:', this.stylistId);
      
      // Test robust API first
      try {
        const result = await robustDirectusApi.getServices(this.stylistId);
        if (result && result.error) {
          logger.warn('⚠️ Robust API failed, testing simple API:', result.error);
          const services = await simpleDirectusApi.getServices(this.stylistId);
          logger.debug('✅ Services retrieved via simple API:', services.length);
          return { success: true, services };
        }
        
        if (result && result.services) {
          logger.debug('✅ Services retrieved via robust API:', result.services.length);
          return { success: true, services: result.services };
        }
        
        throw new Error('No result returned from robust API');
      } catch (error) {
        logger.warn('⚠️ Robust API failed, testing simple API:', error);
        const services = await simpleDirectusApi.getServices(this.stylistId);
        logger.debug('✅ Services retrieved via simple API:', services.length);
        return { success: true, services };
      }
    } catch (error) {
      logger.error('❌ Service retrieval test failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async testServiceUpdate(serviceId: number): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🧪 Testing service update for service:', serviceId);
      
      const updateData = {
        name: 'Updated Test Service',
        description: 'This service has been updated for testing purposes',
        price: '55.00'
      };

      // Test robust API first
      try {
        const result = await robustDirectusApi.updateService(serviceId, updateData);
        if (result.error) {
          logger.warn('⚠️ Robust API failed, testing simple API:', result.error);
          await simpleDirectusApi.updateService(serviceId, updateData);
          logger.debug('✅ Service updated via simple API');
          return { success: true };
        }
        
        logger.debug('✅ Service updated via robust API');
        return { success: true };
      } catch (error) {
        logger.warn('⚠️ Robust API failed, testing simple API:', error);
        await simpleDirectusApi.updateService(serviceId, updateData);
        logger.debug('✅ Service updated via simple API');
        return { success: true };
      }
    } catch (error) {
      logger.error('❌ Service update test failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async testServiceDeletion(serviceId: number): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🧪 Testing service deletion for service:', serviceId);
      
      // Test robust API first
      try {
        const result = await robustDirectusApi.deleteService(serviceId);
        if (result.error) {
          logger.warn('⚠️ Robust API failed, testing simple API:', result.error);
          await simpleDirectusApi.deleteService(serviceId);
          logger.debug('✅ Service deleted via simple API');
          return { success: true };
        }
        
        logger.debug('✅ Service deleted via robust API');
        return { success: true };
      } catch (error) {
        logger.warn('⚠️ Robust API failed, testing simple API:', error);
        await simpleDirectusApi.deleteService(serviceId);
        logger.debug('✅ Service deleted via simple API');
        return { success: true };
      }
    } catch (error) {
      logger.error('❌ Service deletion test failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async runFullTest(): Promise<{ success: boolean; results: any[] }> {
    logger.debug('🧪 Running full service management test for stylist:', this.stylistId);
    
    const results: any[] = [];
    
    // Test 1: Service Creation
    logger.debug('📝 Test 1: Service Creation');
    const createResult = await this.testServiceCreation();
    results.push({ test: 'creation', ...createResult });
    
    if (!createResult.success) {
      logger.error('❌ Service creation failed, stopping tests');
      return { success: false, results };
    }
    
    // Test 2: Service Retrieval
    logger.debug('📝 Test 2: Service Retrieval');
    const retrieveResult = await this.testServiceRetrieval();
    results.push({ test: 'retrieval', ...retrieveResult });
    
    // Test 3: Service Update
    if (createResult.serviceId) {
      logger.debug('📝 Test 3: Service Update');
      const updateResult = await this.testServiceUpdate(createResult.serviceId);
      results.push({ test: 'update', ...updateResult });
      
      // Test 4: Service Deletion
      logger.debug('📝 Test 4: Service Deletion');
      const deleteResult = await this.testServiceDeletion(createResult.serviceId);
      results.push({ test: 'deletion', ...deleteResult });
    }
    
    const allSuccessful = results.every(r => r.success);
    logger.debug('🧪 Full test completed:', allSuccessful ? 'SUCCESS' : 'FAILED');
    logger.debug('📊 Results:', results);
    
    return { success: allSuccessful, results };
  }
}

export const createServiceTestManager = (stylistId: number) => new ServiceTestManager(stylistId);
