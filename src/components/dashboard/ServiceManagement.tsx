import { logger } from '@/utils/logger';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ServiceCard } from './ServiceCard';
import { ServiceFormDialog } from './ServiceFormDialog';
import { useServices } from '@/hooks/useServices';
import { SimpleService, StylistWithProfileData } from '@/lib/simple-directus-api';
import { 
  Plus, 
  AlertCircle,
  Loader2,
  Briefcase
} from 'lucide-react';

interface ServiceManagementProps {
  stylistData: StylistWithProfileData;
  onUpdate?: () => void;
}

const ServiceManagement: React.FC<ServiceManagementProps> = ({ 
  stylistData, 
  onUpdate 
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<SimpleService | null>(null);

  // Debug logging
  logger.debug('🔍 ServiceManagement: stylistData received:', stylistData);
  logger.debug('🔍 ServiceManagement: stylistData.stylist:', stylistData?.stylist);
  logger.debug('🔍 ServiceManagement: stylistData.stylist.id:', stylistData?.stylist?.id);

  // Guard clause to prevent null reference errors
  if (!stylistData?.stylist?.id) {
    logger.debug('❌ ServiceManagement: Guard clause triggered - stylistData.stylist.id is missing');
    return (
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <p>Stylist data not available. Please refresh the page.</p>
            <p className="text-sm mt-2">Debug: stylistData.stylist.id is {stylistData?.stylist?.id}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const {
    services = [],
    loading,
    error,
    addService,
    updateService,
    deleteService,
    toggleActive,
    isAdding,
    isUpdating,
    deleteServiceMutation,
    toggleActiveMutation
  } = useServices(stylistData.stylist.id);

  // Ensure services is always an array and filter out null/undefined items
  const servicesArray: SimpleService[] = Array.isArray(services) 
    ? services.filter((service): service is SimpleService => service != null && service.id != null)
    : [];

  const handleAddService = () => {
    setEditingService(null);
    setIsDialogOpen(true);
  };

  const handleEditService = (service: SimpleService) => {
    setEditingService(service);
    setIsDialogOpen(true);
  };

  const handleSaveService = async (serviceData: Omit<SimpleService, 'id'>) => {
    try {
      logger.debug('💾 Saving service:', serviceData);
      if (editingService) {
        logger.debug('✏️ Updating existing service:', editingService.id);
        await updateService(editingService.id, serviceData);
      } else {
        logger.debug('➕ Creating new service');
        await addService(serviceData);
      }
      logger.debug('✅ Service saved successfully');
      setIsDialogOpen(false);
      setEditingService(null);
      onUpdate?.();
    } catch (error) {
      logger.error('Failed to save service:', error);
      // Error handling is now managed by React Query mutations
    }
  };

  const handleDeleteService = async (serviceId: number) => {
    if (window.confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      try {
        await deleteService(serviceId);
        onUpdate?.();
      } catch (error) {
        logger.error('Failed to delete service:', error);
        // Error handling is now managed by React Query mutations
      }
    }
  };

  const handleToggleActive = async (serviceId: number, isActive: boolean) => {
    try {
      await toggleActive(serviceId, isActive);
      onUpdate?.();
    } catch (error) {
      logger.error('Failed to toggle service status:', error);
      // Error handling is now managed by React Query mutations
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-strandly-brown mx-auto mb-4" />
          <p className="text-muted-foreground">Loading services...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-display text-foreground mb-2">Failed to Load Services</h3>
          <p className="text-muted-foreground mb-4">
            {error.message || 'An error occurred while loading your services.'}
          </p>
          <Button
            onClick={() => window.location.reload()}
            variant="outline"
            className="border-strandly-brown/30 hover:bg-strandly-brown/10"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display text-foreground">Service Management</h2>
          <p className="text-muted-foreground">
            Manage your service offerings, pricing, and availability
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={handleAddService}
            disabled={isAdding}
            className="bg-strandly-brown hover:bg-strandly-brown/90 text-white flex items-center gap-2 disabled:opacity-50"
          >
            {isAdding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {isAdding ? 'Adding...' : 'Add Service'}
          </Button>
        </div>
      </div>

      {/* Services List */}
      {servicesArray.length === 0 ? (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="py-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-strandly-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-8 h-8 text-strandly-brown" />
              </div>
              <h3 className="text-lg font-display text-foreground mb-2">No Services Yet</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Start building your service portfolio by adding your first service. 
                This will help clients understand what you offer and book appointments.
              </p>
              <Button
                onClick={handleAddService}
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Service
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {servicesArray.map((service: SimpleService) => (
            <ServiceCard
              key={service.id}
              service={service}
              onEdit={handleEditService}
              onDelete={handleDeleteService}
              onToggleActive={handleToggleActive}
              isDeleting={deleteServiceMutation.isPending && deleteServiceMutation.variables === service.id}
              isToggling={toggleActiveMutation.isPending && toggleActiveMutation.variables?.serviceId === service.id}
            />
          ))}
        </div>
      )}

      {/* Service Form Dialog */}
      <ServiceFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        service={editingService}
        onSave={handleSaveService}
        loading={isAdding || isUpdating}
      />

      {/* Stats Summary */}
      {servicesArray.length > 0 && (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">{servicesArray.length}</div>
                <div className="text-sm text-muted-foreground">Total Services</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">
                  {servicesArray.filter((s: SimpleService) => s.is_active).length}
                </div>
                <div className="text-sm text-muted-foreground">Active Services</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">
                  {servicesArray.filter((s: SimpleService) => s.requires_confirmation).length}
                </div>
                <div className="text-sm text-muted-foreground">Require Confirmation</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ServiceManagement;