import { logger } from '@/utils/logger';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { 
  Plus, 
  Search, 
  Filter, 
  Link, 
  Euro,
  Clock,
  Scissors,
  DollarSign,
  Calendar
} from 'lucide-react';
import { ServiceDetailsCard } from './ServiceDetailsCard';
import { ServiceLinkingManager, ServiceWithStylist } from '@/lib/serviceLinkingManager';
import { useToastSimple } from '@/hooks/use-toast-simple';

interface EnhancedServiceManagementV2Props {
  stylistData: {
    stylist: {
      id: number;
      first_name?: string;
      last_name?: string;
      business_name?: string;
      headline?: string;
      bio?: string;
      location_address?: string;
      phone_number?: string;
      social_instagram?: string;
      social_website?: string;
      ratings: number;
      total_reviews: number;
      is_verified?: boolean;
      years_experience?: number;
      total_revenue?: number;
      total_bookings?: number;
    };
  };
  onUpdate?: () => void;
}

export const EnhancedServiceManagementV2: React.FC<EnhancedServiceManagementV2Props> = ({ 
  stylistData, 
  onUpdate 
}) => {
  const [services, setServices] = useState<ServiceWithStylist[]>([]);
  const [availableServices, setAvailableServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingService, setEditingService] = useState<ServiceWithStylist | null>(null);
  
  const { showSuccess, showError } = useToastSimple();

  const loadServices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const stylistId = stylistData.stylist.id;
      
      // Validate stylist ID
      const numericId = typeof stylistId === 'string' ? parseInt(stylistId, 10) : stylistId;
      if (!numericId || numericId === 0 || isNaN(numericId)) {
        logger.warn('⚠️ Invalid stylist ID, cannot load services:', stylistId);
        setServices([]);
        setError('Invalid stylist profile. Please refresh the page or contact support.');
        setLoading(false);
        return;
      }
      
      // Check if stylist has a fallback ID (incomplete profile)
      if (typeof stylistId === 'string' && String(stylistId).startsWith('fallback_stylist_')) {
        logger.warn('⚠️ Stylist profile is incomplete, cannot load services');
        setServices([]);
        setError('Please complete your stylist profile before managing services');
        setLoading(false);
        return;
      }
      
      logger.debug('📋 Loading services for stylist:', stylistId);
      
      const servicesWithDetails = await ServiceLinkingManager.getStylistServicesWithDetails(
        stylistId
      );
      
      logger.debug('📋 Loaded services:', servicesWithDetails);
      logger.debug('📋 Services count:', servicesWithDetails.length);
      
      // Ensure we always set an array, even if empty
      setServices(Array.isArray(servicesWithDetails) ? servicesWithDetails : []);
    } catch (err: any) {
      logger.error('❌ Error loading services:', err);
      logger.error('❌ Error details:', {
        message: err.message,
        stack: err.stack,
        stylistId: stylistData.stylist.id
      });
      // Don't set error for expected cases (like invalid ID) - already handled above
      if (err.message !== 'Stylist profile not found') {
        setError(err.message || 'Failed to load services');
      }
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [stylistData.stylist.id]);

  // Load services on component mount and when stylist ID changes
  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const loadAvailableServices = async () => {
    try {
      const available = await ServiceLinkingManager.getAvailableServicesForLinking();
      setAvailableServices(available);
    } catch (err: any) {
      logger.error('❌ Error loading available services:', err);
    }
  };

  const handleLinkService = async (serviceId: number) => {
    try {
      logger.debug('🔗 Linking service:', { serviceId, stylistId: stylistData.stylist.id });
      
      const result = await ServiceLinkingManager.linkServiceToStylist(
        stylistData.stylist.id, 
        serviceId
      );
      
      logger.debug('🔗 Link result:', result);
      
      if (result.success) {
        showSuccess('Service linked successfully!');
        
        // Close dialog first
        setShowLinkDialog(false);
        
        // Wait a bit for the database to sync, then reload services
        // Use a longer delay to ensure database replication
        setTimeout(async () => {
          await loadServices();
          onUpdate?.();
          
          // Retry once more after 1.5 seconds if needed (database might need more time)
          setTimeout(async () => {
            logger.debug('🔄 Final service reload check...');
            await loadServices();
            onUpdate?.();
          }, 1500);
        }, 1000);
      } else {
        showError(result.error || 'Failed to link service');
        logger.error('❌ Failed to link service:', result.error);
      }
    } catch (err: any) {
      logger.error('❌ Error linking service:', err);
      logger.error('❌ Error details:', {
        message: err.message,
        stack: err.stack,
        serviceId,
        stylistId: stylistData.stylist.id
      });
      showError(err.message || 'Failed to link service');
    }
  };


  const handleCreateService = async (serviceData: any) => {
    try {
      logger.debug('🆕 Creating service:', { serviceData, stylistId: stylistData.stylist.id });
      
      const result = await ServiceLinkingManager.createAndLinkService(
        stylistData.stylist.id,
        serviceData
      );
      
      logger.debug('🆕 Create result:', result);
      
      if (result.success) {
        showSuccess('Service created and linked successfully!');
        
        // Close dialog first
        setShowCreateDialog(false);
        
        // Wait a bit for the database to sync, then reload services
        // Use a longer delay to ensure database replication
        setTimeout(async () => {
          await loadServices();
          onUpdate?.();
          
          // Retry once more after 1.5 seconds if needed (database might need more time)
          setTimeout(async () => {
            logger.debug('🔄 Final service reload check...');
            await loadServices();
            onUpdate?.();
          }, 1500);
        }, 1000);
      } else {
        showError(result.error || 'Failed to create service');
        logger.error('❌ Failed to create service:', result.error);
      }
    } catch (err: any) {
      logger.error('❌ Error creating service:', err);
      logger.error('❌ Error details:', {
        message: err.message,
        stack: err.stack,
        serviceData,
        stylistId: stylistData.stylist.id
      });
      showError(err.message || 'Failed to create service');
    }
  };

  const handleUpdateService = async (serviceId: number, updates: any) => {
    try {
      logger.debug('🔄 Updating service:', { serviceId, updates });
      
      const result = await ServiceLinkingManager.updateLinkedService(serviceId, updates);
      
      logger.debug('🔄 Update result:', result);
      
      if (result.success) {
        showSuccess('Service updated successfully!');
        
        // Close dialog first
        setEditingService(null);
        
        // Wait a bit for the database to sync, then reload services
        setTimeout(async () => {
          await loadServices();
          onUpdate?.();
        }, 500);
      } else {
        showError(result.error || 'Failed to update service');
        logger.error('❌ Failed to update service:', result.error);
      }
    } catch (err: any) {
      logger.error('❌ Error updating service:', err);
      logger.error('❌ Error details:', {
        message: err.message,
        stack: err.stack,
        serviceId,
        updates
      });
      showError(err.message || 'Failed to update service');
    }
  };

  const handleDeleteService = async (serviceId: number) => {
    if (!confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      return;
    }
    
    try {
      logger.debug('🗑️ Deleting service:', serviceId);
      
      const result = await ServiceLinkingManager.deleteServiceAndUnlink(serviceId);
      
      logger.debug('🗑️ Delete result:', result);
      
      if (result.success) {
        showSuccess('Service deleted successfully!');
        
        // Optimistically update the UI
        setServices(prevServices => prevServices.filter(s => s.id !== serviceId));
        
        // Reload to ensure consistency
        setTimeout(async () => {
          await loadServices();
          onUpdate?.();
        }, 300);
      } else {
        showError(result.error || 'Failed to delete service');
        logger.error('❌ Failed to delete service:', result.error);
      }
    } catch (err: any) {
      logger.error('❌ Error deleting service:', err);
      logger.error('❌ Error details:', {
        message: err.message,
        stack: err.stack,
        serviceId
      });
      showError(err.message || 'Failed to delete service');
    }
  };

  const handleOpenLinkDialog = async () => {
    await loadAvailableServices();
    setShowLinkDialog(true);
  };

  const categories = [
    'all', 
    'Braids', 
    'Twists', 
    'Locs', 
    'Natural Hair', 
    'Protective Styles',
    'Hair Care',
    'Consultation',
    'Maintenance'
  ];

  const filteredServices = services.filter(service => {
    const matchesSearch = service.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         service.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || service.service_category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const availableServicesToLink = availableServices.filter(service => 
    !services.some(linkedService => linkedService.id === service.id)
  );

  // Helper function to check if data exists
  const hasData = (value: any): boolean => {
    return value !== null && value !== undefined && value !== '';
  };

  // Calculate revenue and bookings
  const totalRevenue = stylistData?.stylist?.total_revenue || 0;
  const totalBookings = stylistData?.stylist?.total_bookings || 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 sm:py-16 md:py-20">
        <div className="text-center">
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 animate-spin rounded-full border-4 border-strandly-brown border-t-transparent mx-auto mb-4" />
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground">Loading services...</p>
        </div>
      </div>
    );
  }

  if (error) {
    const isIncompleteProfile = error.includes('complete your stylist profile');
    
    return (
      <Card className="bg-background border-red-200 shadow-warm">
        <CardContent className="p-4 sm:p-6 md:p-8">
          <div className="text-center text-red-600">
            <p className="text-sm sm:text-base mb-4">{error}</p>
            {isIncompleteProfile ? (
              <div className="space-y-2 sm:space-y-4">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Complete your profile setup to start managing services
                </p>
                <Button 
                  onClick={() => window.location.reload()} 
                  className="bg-strandly-brown hover:bg-strandly-brown/90 text-white px-4 py-3 sm:px-6 sm:py-3"
                  size="lg"
                >
                  Refresh Page
                </Button>
              </div>
            ) : (
              <Button 
                onClick={loadServices} 
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white px-4 py-3 sm:px-6 sm:py-3"
                size="lg"
              >
                Try Again
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {/* Total Revenue Card */}
        <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center space-x-3 sm:space-x-4">
              <div className="p-2 sm:p-3 bg-[#6B3F1D]/10 rounded-lg flex-shrink-0">
                <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-[#6B3F1D]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">
                  Total Revenue
                </p>
                <p className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground font-display">
                  {hasData(totalRevenue) && totalRevenue > 0
                    ? `€${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : "€0.00"}
                </p>
                {(!hasData(totalRevenue) || totalRevenue === 0) && (
                  <p className="text-xs text-muted-foreground mt-1 opacity-75">
                    Start booking to earn revenue
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Bookings Card */}
        <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center space-x-3 sm:space-x-4">
              <div className="p-2 sm:p-3 bg-[#6B3F1D]/10 rounded-lg flex-shrink-0">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-[#6B3F1D]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">
                  Total Bookings
                </p>
                <p className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground font-display">
                  {totalBookings || 0}
                </p>
                {(!hasData(totalBookings) || totalBookings === 0) && (
                  <p className="text-xs text-muted-foreground mt-1 opacity-75">
                    Complete your profile to get bookings
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Header Section */}
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 sm:gap-6">
          <div className="flex-1">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-display text-foreground mb-2 sm:mb-3">
              Service Management
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground font-body">
              Manage your hair styling services and offerings.
              {services.length > 0 && (
                <span className="block mt-1 sm:mt-2">
                  You have {services.length} service{services.length === 1 ? '' : 's'} linked.
                </span>
              )}
            </p>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row flex-wrap sm:flex-nowrap gap-2 sm:gap-3 w-full sm:w-auto">
            <Button
              onClick={handleOpenLinkDialog}
              variant="outline"
              className="w-full sm:w-auto md:flex-1 min-w-0 border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/10 text-foreground px-4 py-3 sm:px-6 sm:py-3 min-h-[44px]"
              size="lg"
            >
              <Link className="mr-2 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" aria-hidden="true" />
              <span className="text-sm sm:text-base truncate max-w-full">Link Existing Service</span>
            </Button>
            <Button
              onClick={() => setShowCreateDialog(true)}
              className="w-full sm:w-auto md:flex-1 min-w-0 bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white px-4 py-3 sm:px-6 sm:py-3 min-h-[44px]"
              size="lg"
            >
              <Plus className="mr-2 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" aria-hidden="true" />
              <span className="text-sm sm:text-base truncate max-w-full">Create New Service</span>
            </Button>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" aria-hidden="true" />
            <Input
              placeholder="Search services..."
              className="pl-9 sm:pl-10 pr-4 py-3 sm:py-3.5 bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground text-sm sm:text-base min-h-[44px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search services"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-[180px] md:w-[200px] bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]">
              <Filter className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map(category => (
                <SelectItem key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Services Grid or Empty State */}
      {filteredServices.length === 0 ? (
        <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
          <CardContent className="p-6 sm:p-8 md:p-12 text-center">
            <div className="flex flex-col items-center justify-center space-y-4 sm:space-y-6">
              <div className="p-4 sm:p-6 bg-[#6B3F1D]/10 rounded-full">
                <Scissors className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 text-[#6B3F1D] mx-auto" aria-hidden="true" />
              </div>
              <div className="space-y-2 sm:space-y-3">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-semibold text-foreground">
                  No Services Found
                </h2>
                <p className="text-sm sm:text-base md:text-lg text-muted-foreground font-body max-w-md mx-auto">
                  {searchQuery || selectedCategory !== 'all' 
                    ? 'No services match your current filters. Try adjusting your search or filter criteria.' 
                    : 'You haven\'t added any services yet. Start by creating or linking a service.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center w-full sm:w-auto pt-2 sm:pt-4">
                <Button
                  onClick={handleOpenLinkDialog}
                  variant="outline"
                  className="w-full sm:w-auto border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/10 text-foreground px-6 py-3 sm:px-8 sm:py-3 min-h-[44px]"
                  size="lg"
                >
                  <Link className="mr-2 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  <span className="text-sm sm:text-base">Link Existing Service</span>
                </Button>
                <Button
                  onClick={() => setShowCreateDialog(true)}
                  className="w-full sm:w-auto bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white px-6 py-3 sm:px-8 sm:py-3 min-h-[44px]"
                  size="lg"
                >
                  <Plus className="mr-2 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  <span className="text-sm sm:text-base">Create New Service</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {filteredServices.map(service => (
            <ServiceDetailsCard
              key={service.id}
              service={service}
              showStylistInfo={false}
              showActions={true}
              onEdit={(service) => setEditingService(service as ServiceWithStylist)}
              onDelete={handleDeleteService}
            />
          ))}
        </div>
      )}

      {/* Link Service Dialog */}
      {showLinkDialog && (
        <Dialog open onOpenChange={setShowLinkDialog}>
          <DialogContent className="w-[calc(100vw-2rem)] sm:w-11/12 lg:w-4/5 xl:w-[1100px] max-w-screen-xl max-h-[90vh] p-3 sm:p-5 md:p-6 flex flex-col">
            <DialogHeader className="flex-shrink-0 sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75 border-b border-[#6B3F1D]/10 pb-3 sm:pb-4">
              <DialogTitle className="flex items-center gap-2 text-xl sm:text-2xl font-display">
                <Link className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                Link Existing Service
              </DialogTitle>
              <DialogDescription className="text-sm sm:text-base font-body">
                Choose from available services to link to your profile
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col min-h-0">
              <div className="grid grid-cols-1 sm:[grid-template-columns:repeat(auto-fill,minmax(260px,1fr))] md:[grid-template-columns:repeat(auto-fill,minmax(280px,1fr))] xl:[grid-template-columns:repeat(auto-fill,minmax(320px,1fr))] gap-4 sm:gap-5 overflow-y-auto px-1 py-2 pr-2">
                {availableServicesToLink.map(service => (
                  <Card 
                    key={service.id} 
                    className="cursor-pointer hover:shadow-md transition-all duration-200 border-[#6B3F1D]/30 bg-background hover:border-[#6B3F1D]/50 overflow-hidden flex flex-col"
                    onClick={() => {
                      handleLinkService(service.id);
                      setShowLinkDialog(false);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleLinkService(service.id);
                        setShowLinkDialog(false);
                      }
                    }}
                    aria-label={`Link ${service.name} service`}
                  >
                    <CardContent className="p-4 sm:p-5 grid grid-rows-[auto,1fr,auto] gap-2 flex-1 min-h-[150px]">
                      <h3 className="font-semibold text-foreground text-base sm:text-lg font-display line-clamp-1 truncate break-words">
                        {service.name}
                      </h3>
                      <p className="text-xs sm:text-sm leading-snug text-muted-foreground line-clamp-2 break-words font-body">
                        {service.description || 'No description available'}
                      </p>
                      <div className="flex items-center justify-between text-xs sm:text-sm pt-2 border-t border-[#6B3F1D]/10">
                        <div className="flex items-center gap-1 text-[#6B3F1D]">
                          <Euro className="w-3 h-3 sm:w-4 sm:h-4" aria-hidden="true" />
                          <span className="font-medium">
                            {typeof service.price === 'number' 
                              ? `€${service.price.toFixed(2)}` 
                              : service.price || '€0.00'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3 h-3 sm:w-4 sm:h-4" aria-hidden="true" />
                          <span>{service.duration_minutes || service.duration || 0}m</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {availableServicesToLink.length === 0 && (
                <div className="text-center py-8 sm:py-12 flex-1 flex items-center justify-center">
                  <div>
                    <p className="text-sm sm:text-base text-muted-foreground font-body mb-2">
                      No available services to link.
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground/75">
                      All services may already be linked to your profile.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Service Dialog */}
      {showCreateDialog && (
        <CreateServiceDialog
          onSave={handleCreateService}
          onClose={() => setShowCreateDialog(false)}
        />
      )}

      {/* Edit Service Dialog */}
      {editingService && (
        <EditServiceDialog
          service={editingService}
          onSave={(updates) => handleUpdateService(editingService.id, updates)}
          onClose={() => setEditingService(null)}
        />
      )}
    </div>
  );
};

// Create Service Dialog Component
const CreateServiceDialog: React.FC<{
  onSave: (serviceData: any) => void;
  onClose: () => void;
}> = ({ onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    duration_minutes: '',
    service_category: '',
    difficulty_level: '',
    tags: '',
    notes: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const serviceData = {
      ...formData,
      price: parseFloat(formData.price),
      duration_minutes: parseInt(formData.duration_minutes),
      tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()) : [],
      is_active: true
    };
    
    onSave(serviceData);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="w-full sm:w-11/12 md:w-3/4 lg:w-2/3 xl:max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl font-display">Create New Service</DialogTitle>
          <DialogDescription className="text-sm sm:text-base font-body">
            Create a custom service for your profile
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Service Name *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter service name"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                required
                aria-label="Service name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Category</label>
              <Select value={formData.service_category} onValueChange={(value) => setFormData(prev => ({ ...prev, service_category: value }))}>
                <SelectTrigger className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Braids">Braids</SelectItem>
                  <SelectItem value="Twists">Twists</SelectItem>
                  <SelectItem value="Locs">Locs</SelectItem>
                  <SelectItem value="Natural Hair">Natural Hair</SelectItem>
                  <SelectItem value="Protective Styles">Protective Styles</SelectItem>
                  <SelectItem value="Hair Care">Hair Care</SelectItem>
                  <SelectItem value="Consultation">Consultation</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm sm:text-base font-medium text-foreground">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe your service"
              className="w-full p-3 sm:p-4 border border-[#6B3F1D]/30 bg-[#e7cfb1] rounded-md resize-none focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground text-sm sm:text-base min-h-[100px]"
              rows={3}
              aria-label="Service description"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Price (€) *</label>
              <Input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                placeholder="e.g., 50.00"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                required
                aria-label="Service price in euros"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Duration (minutes) *</label>
              <Input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: e.target.value }))}
                placeholder="e.g., 120"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                required
                aria-label="Service duration in minutes"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Difficulty Level</label>
              <Select value={formData.difficulty_level} onValueChange={(value) => setFormData(prev => ({ ...prev, difficulty_level: value }))}>
                <SelectTrigger className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Tags (comma-separated)</label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                placeholder="e.g., braids, protective, natural"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                aria-label="Service tags"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm sm:text-base font-medium text-foreground">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes about this service"
              className="w-full p-3 sm:p-4 border border-[#6B3F1D]/30 bg-[#e7cfb1] rounded-md resize-none focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground text-sm sm:text-base min-h-[80px]"
              rows={2}
              aria-label="Additional service notes"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4 pt-4 sm:pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="w-full sm:w-auto border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/10 text-foreground px-6 py-3 min-h-[44px]"
              size="lg"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="w-full sm:w-auto bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white px-6 py-3 min-h-[44px]"
              size="lg"
            >
              Create Service
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Edit Service Dialog Component
const EditServiceDialog: React.FC<{
  service: ServiceWithStylist;
  onSave: (updates: any) => void;
  onClose: () => void;
}> = ({ service, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: service.name,
    description: service.description,
    price: (service.price || 0).toString(),
    duration_minutes: service.duration_minutes.toString(),
    service_category: service.service_category || '',
    difficulty_level: service.difficulty_level || '',
    tags: service.tags?.join(', ') || '',
    notes: service.notes || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updates = {
      ...formData,
      price: parseFloat(formData.price),
      duration_minutes: parseInt(formData.duration_minutes),
      tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()) : []
    };
    
    onSave(updates);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="w-full sm:w-11/12 md:w-3/4 lg:w-2/3 xl:max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl font-display">Edit Service</DialogTitle>
          <DialogDescription className="text-sm sm:text-base font-body">
            Update your service details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Service Name *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter service name"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                required
                aria-label="Service name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Category</label>
              <Select value={formData.service_category} onValueChange={(value) => setFormData(prev => ({ ...prev, service_category: value }))}>
                <SelectTrigger className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Braids">Braids</SelectItem>
                  <SelectItem value="Twists">Twists</SelectItem>
                  <SelectItem value="Locs">Locs</SelectItem>
                  <SelectItem value="Natural Hair">Natural Hair</SelectItem>
                  <SelectItem value="Protective Styles">Protective Styles</SelectItem>
                  <SelectItem value="Hair Care">Hair Care</SelectItem>
                  <SelectItem value="Consultation">Consultation</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm sm:text-base font-medium text-foreground">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe your service"
              className="w-full p-3 sm:p-4 border border-[#6B3F1D]/30 bg-[#e7cfb1] rounded-md resize-none focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground text-sm sm:text-base min-h-[100px]"
              rows={3}
              aria-label="Service description"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Price (€) *</label>
              <Input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                placeholder="e.g., 50.00"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                required
                aria-label="Service price in euros"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Duration (minutes) *</label>
              <Input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: e.target.value }))}
                placeholder="e.g., 120"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                required
                aria-label="Service duration in minutes"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Difficulty Level</label>
              <Select value={formData.difficulty_level} onValueChange={(value) => setFormData(prev => ({ ...prev, difficulty_level: value }))}>
                <SelectTrigger className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-medium text-foreground">Tags (comma-separated)</label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                placeholder="e.g., braids, protective, natural"
                className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground min-h-[44px]"
                aria-label="Service tags"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm sm:text-base font-medium text-foreground">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes about this service"
              className="w-full p-3 sm:p-4 border border-[#6B3F1D]/30 bg-[#e7cfb1] rounded-md resize-none focus:border-[#6B3F1D] focus:ring-[#6B3F1D] text-foreground text-sm sm:text-base min-h-[80px]"
              rows={2}
              aria-label="Additional service notes"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4 pt-4 sm:pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="w-full sm:w-auto border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/10 text-foreground px-6 py-3 min-h-[44px]"
              size="lg"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="w-full sm:w-auto bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white px-6 py-3 min-h-[44px]"
              size="lg"
            >
              Update Service
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
