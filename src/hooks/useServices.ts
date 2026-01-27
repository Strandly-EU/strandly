import { logger } from '@/utils/logger';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { simpleDirectusApi, SimpleService } from '@/lib/simple-directus-api';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';

// Context types for mutations
interface AddServiceContext {
  previousServices: SimpleService[] | undefined;
  tempId: number;
}

interface MutationContext {
  previousServices: SimpleService[] | undefined;
}

export function useServices(stylistId: number) {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToastSimple();

  // Query for fetching services
  const {
    data: services = [],
    isLoading: loading,
    error,
    refetch
  } = useQuery<SimpleService[], Error>({
    queryKey: ['stylistServices', stylistId],
    queryFn: async () => {
      logger.debug('🔍 useServices: Fetching services for stylist:', stylistId, 'Type:', typeof stylistId);
      
      // Try robust API first
      try {
        const result = await robustDirectusApi.getServices(stylistId);
        
        if (result && result.error) {
          logger.warn('⚠️ Robust API returned error, falling back to simple API:', result.error);
          const services = await simpleDirectusApi.getServices(stylistId);
          logger.debug('📦 Services data fetched successfully from simple API');
          return services;
        }
        
        if (result && result.services) {
          logger.debug('📦 Services data received from robust API:', result.services);
          return result.services;
        }
        
        logger.warn('⚠️ No services returned from robust API, trying simple API');
        const services = await simpleDirectusApi.getServices(stylistId);
        return services;
      } catch (error) {
        logger.warn('⚠️ Robust API failed, falling back to simple API:', error);
        const servicesData = await simpleDirectusApi.getServices(stylistId);
        logger.debug('📦 Services data received from simple API:', servicesData);
        return servicesData;
      }
    },
    enabled: !!stylistId,
    staleTime: 0, // Always refetch for immediate updates
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Query for fetching junctions (needed for deletion)
  const { data: junctions = [] } = useQuery<any[]>({
    queryKey: ['stylistServiceJunctions', stylistId],
    queryFn: async () => {
      logger.debug('🔗 Fetching junctions for stylist:', stylistId);
      const junctionsData = await simpleDirectusApi.getStylistServiceJunctions(stylistId);
      logger.debug('🔗 Junctions data received:', junctionsData);
      return junctionsData;
    },
    enabled: !!stylistId,
    staleTime: 0, // Always refetch for immediate updates
  });

  // Mutation for adding a service
  const addServiceMutation = useMutation<any, Error, Omit<SimpleService, 'id'>, AddServiceContext>({
    mutationFn: async (serviceData) => {
      logger.debug('🔧 Creating service with data:', serviceData);
      
      // Try robust API first
      try {
        const result = await robustDirectusApi.createService(serviceData);
        if (result.error) {
          logger.warn('⚠️ Robust API returned error, falling back to simple API:', result.error);
          const newService = await simpleDirectusApi.createService(serviceData);
          logger.debug('✅ Service created via simple API:', newService);
          
          if (newService) {
            logger.debug('🔗 Linking service to stylist:', stylistId, newService.id);
            await simpleDirectusApi.linkServiceToStylist(stylistId, newService.id);
            logger.debug('✅ Service linked successfully');
          }
          
          return newService;
        }
        
        logger.debug('✅ Service created via robust API:', result.service);
        
        if (result.service) {
          logger.debug('🔗 Linking service to stylist:', stylistId, result.service.id);
          const linkResult = await robustDirectusApi.linkServiceToStylist(stylistId, result.service.id);
          if (linkResult.error) {
            logger.warn('⚠️ Failed to link service via robust API, trying simple API');
            await simpleDirectusApi.linkServiceToStylist(stylistId, result.service.id);
          }
          logger.debug('✅ Service linked successfully');
        }
        
        return result.service;
      } catch (error) {
        logger.warn('⚠️ Robust API failed, falling back to simple API:', error);
        const newService = await simpleDirectusApi.createService(serviceData);
        logger.debug('✅ Service created via simple API:', newService);
        
        if (newService) {
          logger.debug('🔗 Linking service to stylist:', stylistId, newService.id);
          await simpleDirectusApi.linkServiceToStylist(stylistId, newService.id);
          logger.debug('✅ Service linked successfully');
        }
        
        return newService;
      }
    },
    onMutate: async (serviceData) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['stylistServices', stylistId] });
      
      // Snapshot the previous value
      const previousServices = queryClient.getQueryData<SimpleService[]>(['stylistServices', stylistId]);
      
      // Create temp service with a stable temp ID
      const tempId = -Date.now();
      const tempService: SimpleService = {
        id: tempId,
        ...serviceData,
        date_created: new Date().toISOString(),
        date_updated: new Date().toISOString(),
      };
      
      // Optimistically update
      queryClient.setQueryData<SimpleService[]>(['stylistServices', stylistId], (old = []) => [
        ...old,
        tempService,
      ]);
      
      return { previousServices, tempId };
    },
    onSuccess: (newService, _variables, context) => {
      // Replace optimistic update with real data
      queryClient.setQueryData(['stylistServices', stylistId], (old: SimpleService[] = []) =>
        old
          .filter(service => service != null && service.id !== context?.tempId)
          .concat(newService ? [newService] : [])
      );
      queryClient.invalidateQueries({ queryKey: ['stylistServiceJunctions', stylistId] });
      // Invalidate stylist data to refresh client-side views
      queryClient.invalidateQueries({ queryKey: ['stylistData'] });
      queryClient.invalidateQueries({ queryKey: ['stylists'] });
      // Force refetch to ensure consistency
      refetch();
      showSuccess('Service created successfully');
    },
    onError: (error, _variables, context) => {
      logger.error('Failed to add service:', error);
      // Rollback to previous state
      if (context?.previousServices) {
        queryClient.setQueryData(['stylistServices', stylistId], context.previousServices);
      }
      showError('Failed to create service');
    },
  });

  // Mutation for updating a service
  const updateServiceMutation = useMutation<any, Error, { serviceId: number; serviceData: Partial<SimpleService> }, MutationContext>({
    mutationFn: async ({ serviceId, serviceData }) => {
      logger.debug('🔧 Updating service:', serviceId, serviceData);
      
      // Try robust API first
      try {
        const result = await robustDirectusApi.updateService(serviceId, serviceData);
        if (result.error) {
          logger.warn('⚠️ Robust API returned error, falling back to simple API:', result.error);
          const updatedService = await simpleDirectusApi.updateService(serviceId, serviceData);
          logger.debug('✅ Service updated via simple API:', updatedService);
          return updatedService;
        }
        logger.debug('✅ Service updated via robust API:', result.service);
        return result.service;
      } catch (error) {
        logger.warn('⚠️ Robust API failed, falling back to simple API:', error);
        const updatedService = await simpleDirectusApi.updateService(serviceId, serviceData);
        logger.debug('✅ Service updated via simple API:', updatedService);
        return updatedService;
      }
    },
    onMutate: async ({ serviceId, serviceData }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['stylistServices', stylistId] });
      
      // Snapshot the previous value
      const previousServices = queryClient.getQueryData<SimpleService[]>(['stylistServices', stylistId]);
      
      // Optimistically update
      queryClient.setQueryData<SimpleService[]>(['stylistServices', stylistId], (old = []) =>
        old.map(service => 
          service.id === serviceId 
            ? { ...service, ...serviceData, date_updated: new Date().toISOString() }
            : service
        )
      );
      
      return { previousServices };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylistServices', stylistId] });
      // Invalidate stylist data to refresh client-side views
      queryClient.invalidateQueries({ queryKey: ['stylistData'] });
      queryClient.invalidateQueries({ queryKey: ['stylists'] });
      // Force refetch to ensure consistency
      refetch();
      showSuccess('Service updated successfully');
    },
    onError: (error, _variables, context) => {
      logger.error('Failed to update service:', error);
      // Rollback to previous state
      if (context?.previousServices) {
        queryClient.setQueryData(['stylistServices', stylistId], context.previousServices);
      }
      showError('Failed to update service');
    },
  });

  // Mutation for deleting a service
  const deleteServiceMutation = useMutation<void, Error, number, MutationContext>({
    mutationFn: async (serviceId) => {
      logger.debug('🗑️ Deleting service:', serviceId);
      
      // Find the junction record to get its ID
      const junction = junctions.find(j => j.services_id === serviceId);
      logger.debug('🔗 Found junction:', junction);
      
      if (junction) {
        logger.debug('🔓 Unlinking service from stylist:', junction.id);
        await simpleDirectusApi.unlinkServiceFromStylist(junction.id);
      }
      
      logger.debug('🗑️ Deleting service from database:', serviceId);
      
      // Try robust API first
      try {
        const result = await robustDirectusApi.deleteService(serviceId);
        if (result.error) {
          logger.warn('⚠️ Robust API returned error, falling back to simple API:', result.error);
          await simpleDirectusApi.deleteService(serviceId);
          logger.debug('✅ Service deleted via simple API');
        } else {
          logger.debug('✅ Service deleted via robust API');
        }
      } catch (error) {
        logger.warn('⚠️ Robust API failed, falling back to simple API:', error);
        await simpleDirectusApi.deleteService(serviceId);
        logger.debug('✅ Service deleted via simple API');
      }
    },
    onMutate: async (serviceId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['stylistServices', stylistId] });
      
      // Snapshot the previous value
      const previousServices = queryClient.getQueryData<SimpleService[]>(['stylistServices', stylistId]);
      
      // Optimistically remove
      queryClient.setQueryData<SimpleService[]>(['stylistServices', stylistId], (old = []) =>
        old.filter(service => service.id !== serviceId)
      );
      
      return { previousServices };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylistServices', stylistId] });
      queryClient.invalidateQueries({ queryKey: ['stylistServiceJunctions', stylistId] });
      // Invalidate stylist data to refresh client-side views
      queryClient.invalidateQueries({ queryKey: ['stylistData'] });
      queryClient.invalidateQueries({ queryKey: ['stylists'] });
      // Force refetch to ensure consistency
      refetch();
      showSuccess('Service deleted successfully');
    },
    onError: (error, _variables, context) => {
      logger.error('Failed to delete service:', error);
      // Rollback to previous state
      if (context?.previousServices) {
        queryClient.setQueryData(['stylistServices', stylistId], context.previousServices);
      }
      showError('Failed to delete service');
    },
  });

  // Mutation for toggling active status
  const toggleActiveMutation = useMutation<any, Error, { serviceId: number; isActive: boolean }, MutationContext>({
    mutationFn: async ({ serviceId, isActive }) => {
      logger.debug('🔄 Toggling service status:', serviceId, isActive);
      const updatedService = await simpleDirectusApi.updateService(serviceId, { is_active: isActive });
      logger.debug('✅ Service status updated');
      return updatedService;
    },
    onMutate: async ({ serviceId, isActive }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['stylistServices', stylistId] });
      
      // Snapshot the previous value
      const previousServices = queryClient.getQueryData<SimpleService[]>(['stylistServices', stylistId]);
      
      // Optimistically update
      queryClient.setQueryData<SimpleService[]>(['stylistServices', stylistId], (old = []) =>
        old.map(service => 
          service.id === serviceId 
            ? { ...service, is_active: isActive }
            : service
        )
      );
      
      return { previousServices };
    },
    onSuccess: (_, { isActive }) => {
      queryClient.invalidateQueries({ queryKey: ['stylistServices', stylistId] });
      // Invalidate stylist data to refresh client-side views
      queryClient.invalidateQueries({ queryKey: ['stylistData'] });
      queryClient.invalidateQueries({ queryKey: ['stylists'] });
      // Force refetch to ensure consistency
      refetch();
      showSuccess(`Service ${isActive ? 'activated' : 'deactivated'} successfully`);
    },
    onError: (error, _variables, context) => {
      logger.error('Failed to toggle service status:', error);
      // Rollback to previous state
      if (context?.previousServices) {
        queryClient.setQueryData(['stylistServices', stylistId], context.previousServices);
      }
      showError('Failed to update service status');
    },
  });

  // Optimistic updates for better UX
  const addService = async (serviceData: Omit<SimpleService, 'id'>) => {
    return addServiceMutation.mutateAsync(serviceData);
  };

  const updateService = async (serviceId: number, serviceData: Partial<SimpleService>) => {
    return updateServiceMutation.mutateAsync({ serviceId, serviceData });
  };

  const deleteService = async (serviceId: number) => {
    return deleteServiceMutation.mutateAsync(serviceId);
  };

  const toggleActive = async (serviceId: number, isActive: boolean) => {
    return toggleActiveMutation.mutateAsync({ serviceId, isActive });
  };

  return {
    services,
    loading,
    error,
    addService,
    updateService,
    deleteService,
    toggleActive,
    refetch,
    // Mutation states for UI feedback
    isAdding: addServiceMutation.isPending,
    isUpdating: updateServiceMutation.isPending,
    isDeleting: deleteServiceMutation.isPending,
    isToggling: toggleActiveMutation.isPending,
    // Individual mutation states
    addServiceMutation,
    updateServiceMutation,
    deleteServiceMutation,
    toggleActiveMutation,
  };
}
