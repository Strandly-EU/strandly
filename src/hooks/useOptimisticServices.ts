import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SimpleService } from '@/lib/simple-directus-api';

export const useOptimisticServices = (stylistId: number) => {
  const queryClient = useQueryClient();

  const optimisticAddService = useCallback((newService: SimpleService) => {
    queryClient.setQueryData(['stylistServices', stylistId], (old: SimpleService[] = []) => [
      ...old.filter(service => service != null), // Filter out null/undefined services
      newService
    ]);
  }, [queryClient, stylistId]);

  const optimisticUpdateService = useCallback((serviceId: number, updates: Partial<SimpleService>) => {
    queryClient.setQueryData(['stylistServices', stylistId], (old: SimpleService[] = []) =>
      old
        .filter(service => service != null) // Filter out null/undefined services
        .map(service => 
          service.id === serviceId 
            ? { ...service, ...updates }
            : service
        )
    );
  }, [queryClient, stylistId]);

  const optimisticDeleteService = useCallback((serviceId: number) => {
    queryClient.setQueryData(['stylistServices', stylistId], (old: SimpleService[] = []) =>
      old
        .filter(service => service != null) // Filter out null/undefined services
        .filter(service => service.id !== serviceId)
    );
  }, [queryClient, stylistId]);

  const revertOptimisticUpdate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['stylistServices', stylistId] });
  }, [queryClient, stylistId]);

  return {
    optimisticAddService,
    optimisticUpdateService,
    optimisticDeleteService,
    revertOptimisticUpdate,
  };
};
