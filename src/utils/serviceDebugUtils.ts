// Service Debug Utilities
// This file contains utilities to debug service linking and data flow issues

import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';

export interface ServiceDebugInfo {
  stylistId: number;
  servicesInJunction: any[];
  servicesInStylistProfile: any[];
  servicesInClientDiscovery: any[];
  junctionTableExists: boolean;
  stylistProfileExists: boolean;
  servicesTableExists: boolean;
}

export class ServiceDebugger {
  private stylistId: number;

  constructor(stylistId: number) {
    this.stylistId = stylistId;
  }

  async debugServiceFlow(): Promise<ServiceDebugInfo> {
    console.log('🔍 Debugging service flow for stylist:', this.stylistId);
    
    const debugInfo: ServiceDebugInfo = {
      stylistId: this.stylistId,
      servicesInJunction: [],
      servicesInStylistProfile: [],
      servicesInClientDiscovery: [],
      junctionTableExists: false,
      stylistProfileExists: false,
      servicesTableExists: false
    };

    try {
      // Check if stylist profile exists
      try {
        const stylistProfile = await simpleDirectusApi.readItems('stylist_profiles', {
          filter: { id: { _eq: this.stylistId } }
        });
        debugInfo.stylistProfileExists = stylistProfile && stylistProfile.length > 0;
        console.log('✅ Stylist profile exists:', debugInfo.stylistProfileExists);
      } catch (error) {
        console.error('❌ Failed to check stylist profile:', error);
      }

      // Check if services table exists and has data
      try {
        const services = await simpleDirectusApi.readItems('services', {
          filter: { id: { _nnull: true } }
        });
        debugInfo.servicesTableExists = true;
        console.log('✅ Services table exists with', services.length, 'services');
      } catch (error) {
        console.error('❌ Failed to check services table:', error);
      }

      // Check junction table
      try {
        const junctionServices = await simpleDirectusApi.readItems('stylist_profiles_services', {
          filter: { stylist_profiles_id: { _eq: this.stylistId } }
        });
        debugInfo.servicesInJunction = junctionServices || [];
        debugInfo.junctionTableExists = true;
        console.log('✅ Junction table exists with', junctionServices.length, 'links for this stylist');
      } catch (error) {
        console.error('❌ Failed to check junction table:', error);
      }

      // Check services in stylist profile
      try {
        const stylistWithServices = await simpleDirectusApi.readItems('stylist_profiles', {
          filter: { id: { _eq: this.stylistId } },
          fields: ['services.services_id.*']
        });
        debugInfo.servicesInStylistProfile = stylistWithServices[0]?.services || [];
        console.log('✅ Services in stylist profile:', debugInfo.servicesInStylistProfile.length);
      } catch (error) {
        console.error('❌ Failed to check services in stylist profile:', error);
      }

      // Check services in client discovery
      try {
        const allStylists = await simpleDirectusApi.getStylists();
        const stylistInDiscovery = allStylists.find(s => s.stylist.id === this.stylistId);
        debugInfo.servicesInClientDiscovery = stylistInDiscovery?.stylist?.services || [];
        console.log('✅ Services in client discovery:', debugInfo.servicesInClientDiscovery.length);
      } catch (error) {
        console.error('❌ Failed to check services in client discovery:', error);
      }

      return debugInfo;
    } catch (error) {
      console.error('❌ Debug failed:', error);
      return debugInfo;
    }
  }

  async fixServiceLinking(): Promise<{ success: boolean; error?: string; fixedCount?: number }> {
    try {
      console.log('🔧 Attempting to fix service linking for stylist:', this.stylistId);
      
      // Get all services
      const allServices = await simpleDirectusApi.readItems('services', {
        filter: { id: { _nnull: true } }
      });
      
      if (!allServices || allServices.length === 0) {
        return { success: false, error: 'No services found in database' };
      }

      // Get existing links
      const existingLinks = await simpleDirectusApi.readItems('stylist_profiles_services', {
        filter: { stylist_profiles_id: { _eq: this.stylistId } }
      });

      const linkedServiceIds = existingLinks.map(link => link.services_id);
      const unlinkedServices = allServices.filter(service => !linkedServiceIds.includes(service.id));

      console.log('📊 Service linking status:', {
        totalServices: allServices.length,
        alreadyLinked: linkedServiceIds.length,
        unlinked: unlinkedServices.length
      });

      if (unlinkedServices.length === 0) {
        return { success: true, fixedCount: 0 };
      }

      // Link unlinked services
      let fixedCount = 0;
      for (const service of unlinkedServices) {
        try {
          console.log('🔗 Linking service:', service.name, service.id);
          const linkResult = await simpleDirectusApi.linkServiceToStylist(this.stylistId, service.id);
          if (linkResult) {
            fixedCount++;
            console.log('✅ Successfully linked service:', service.name);
          }
        } catch (error) {
          console.error('❌ Failed to link service:', service.name, error);
        }
      }

      console.log('🔧 Service linking fix completed. Fixed:', fixedCount);
      return { success: true, fixedCount };

    } catch (error) {
      console.error('❌ Failed to fix service linking:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async createTestServices(): Promise<{ success: boolean; error?: string; services?: any[] }> {
    try {
      console.log('🧪 Creating test services for stylist:', this.stylistId);
      
      const testServices = [
        {
          name: 'Test Service 1',
          description: 'This is a test service for debugging',
          price: '25.00',
          currency: 'EUR',
          price_is_from: false,
          duration_minutes: 30,
          is_active: true,
          buffer_time_after: 5,
          requires_confirmation: false,
          display_order: 1
        },
        {
          name: 'Test Service 2',
          description: 'Another test service for debugging',
          price: '50.00',
          currency: 'EUR',
          price_is_from: true,
          duration_minutes: 60,
          is_active: true,
          buffer_time_after: 10,
          requires_confirmation: true,
          display_order: 2
        }
      ];

      const createdServices = [];
      
      for (const serviceData of testServices) {
        try {
          // Create service
          const service = await simpleDirectusApi.createService(serviceData);
          if (service) {
            console.log('✅ Created test service:', service.name, service.id);
            
            // Link to stylist
            const linkResult = await simpleDirectusApi.linkServiceToStylist(this.stylistId, service.id);
            if (linkResult) {
              console.log('✅ Linked test service to stylist');
              createdServices.push(service);
            } else {
              console.error('❌ Failed to link test service to stylist');
            }
          }
        } catch (error) {
          console.error('❌ Failed to create test service:', serviceData.name, error);
        }
      }

      return { success: true, services: createdServices };

    } catch (error) {
      console.error('❌ Failed to create test services:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}

export const createServiceDebugger = (stylistId: number) => new ServiceDebugger(stylistId);
