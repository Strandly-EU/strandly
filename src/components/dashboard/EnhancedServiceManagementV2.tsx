import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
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
  Scissors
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

  // Load services on component mount
  useEffect(() => {
    loadServices();
  }, [stylistData.stylist.id]);

  const loadServices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if stylist has a fallback ID (incomplete profile)
      if (typeof stylistData.stylist.id === 'string' && String(stylistData.stylist.id).startsWith('fallback_stylist_')) {
        logger.warn('⚠️ Stylist profile is incomplete, cannot load services');
        setServices([]);
        setError('Please complete your stylist profile before managing services');
        return;
      }
      
      const servicesWithDetails = await ServiceLinkingManager.getStylistServicesWithDetails(
        stylistData.stylist.id
      );
      
      setServices(servicesWithDetails);
      logger.debug('📋 Loaded services:', servicesWithDetails);
    } catch (err: any) {
      logger.error('❌ Error loading services:', err);
      setError(err.message || 'Failed to load services');
    } finally {
      setLoading(false);
    }
  };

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
      const result = await ServiceLinkingManager.linkServiceToStylist(
        stylistData.stylist.id, 
        serviceId
      );
      
      if (result.success) {
        showSuccess('Service linked successfully!');
        await loadServices();
        onUpdate?.();
      } else {
        showError(result.error || 'Failed to link service');
      }
    } catch (err: any) {
      logger.error('❌ Error linking service:', err);
      showError(err.message || 'Failed to link service');
    }
  };


  const handleCreateService = async (serviceData: any) => {
    try {
      const result = await ServiceLinkingManager.createAndLinkService(
        stylistData.stylist.id,
        serviceData
      );
      
      if (result.success) {
        showSuccess('Service created and linked successfully!');
        await loadServices();
        onUpdate?.();
        setShowCreateDialog(false);
      } else {
        showError(result.error || 'Failed to create service');
      }
    } catch (err: any) {
      logger.error('❌ Error creating service:', err);
      showError(err.message || 'Failed to create service');
    }
  };

  const handleUpdateService = async (serviceId: number, updates: any) => {
    try {
      const result = await ServiceLinkingManager.updateLinkedService(serviceId, updates);
      
      if (result.success) {
        showSuccess('Service updated successfully!');
        await loadServices();
        onUpdate?.();
        setEditingService(null);
      } else {
        showError(result.error || 'Failed to update service');
      }
    } catch (err: any) {
      logger.error('❌ Error updating service:', err);
      showError(err.message || 'Failed to update service');
    }
  };

  const handleDeleteService = async (serviceId: number) => {
    if (!confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      return;
    }
    
    try {
      const result = await ServiceLinkingManager.deleteServiceAndUnlink(serviceId);
      
      if (result.success) {
        showSuccess('Service deleted successfully!');
        await loadServices();
        onUpdate?.();
      } else {
        showError(result.error || 'Failed to delete service');
      }
    } catch (err: any) {
      logger.error('❌ Error deleting service:', err);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-8 h-8 animate-spin rounded-full border-4 border-strandly-brown border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading services...</p>
        </div>
      </div>
    );
  }

  if (error) {
    const isIncompleteProfile = error.includes('complete your stylist profile');
    
    return (
      <Card className="bg-background border-red-200 shadow-warm">
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            <p className="mb-4">{error}</p>
            {isIncompleteProfile ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Complete your profile setup to start managing services
                </p>
                <Button 
                  onClick={() => window.location.reload()} 
                  className="bg-strandly-brown hover:bg-strandly-brown/90"
                >
                  Refresh Page
                </Button>
              </div>
            ) : (
              <Button 
                onClick={loadServices} 
                className="bg-strandly-brown hover:bg-strandly-brown/90"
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display text-foreground">Service Management</h2>
          <p className="text-muted-foreground">
            Manage your hair styling services and offerings. 
            {services.length > 0 && ` You have ${services.length} service${services.length === 1 ? '' : 's'} linked.`}
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={handleOpenLinkDialog}
            variant="outline"
            className="border-strandly-brown/30 hover:bg-strandly-brown/10"
          >
            <Link className="mr-2 h-4 w-4" />
            Link Existing Service
          </Button>
          <Button
            onClick={() => setShowCreateDialog(true)}
            className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create New Service
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search services..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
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

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <Card className="bg-background border-strandly-brown/20 shadow-warm">
          <CardContent className="p-8 text-center">
            <Scissors className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Services Found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || selectedCategory !== 'all' 
                ? 'No services match your current filters.' 
                : 'You haven\'t added any services yet. Start by creating or linking a service.'}
            </p>
            <div className="flex gap-2 justify-center">
              <Button
                onClick={handleOpenLinkDialog}
                variant="outline"
                className="border-strandly-brown/30 hover:bg-strandly-brown/10"
              >
                <Link className="mr-2 h-4 w-4" />
                Link Existing Service
              </Button>
              <Button
                onClick={() => setShowCreateDialog(true)}
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create New Service
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map(service => (
            <ServiceDetailsCard
              key={service.id}
              service={service}
              showStylistInfo={false}
              showActions={true}
              onEdit={(service) => setEditingService(service as ServiceWithStylist)}
              onDelete={handleDeleteService}
              // No onBook prop for stylist dashboard - stylists manage, not book services
            />
          ))}
        </div>
      )}

      {/* Link Service Dialog */}
      {showLinkDialog && (
        <Dialog open onOpenChange={setShowLinkDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Link className="w-5 h-5" />
                Link Existing Service
              </DialogTitle>
              <DialogDescription>
                Choose from available services to link to your profile
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto">
              {availableServicesToLink.map(service => (
                <Card 
                  key={service.id} 
                  className="cursor-pointer hover:shadow-md transition-shadow border-strandly-brown/20"
                  onClick={() => {
                    handleLinkService(service.id);
                    setShowLinkDialog(false);
                  }}
                >
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-foreground mb-2">{service.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {service.description}
                    </p>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1 text-strandly-brown">
                        <Euro className="w-4 h-4" />
                        <span className="font-medium">{service.price}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>{service.duration_minutes}m</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {availableServicesToLink.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No available services to link.</p>
              </div>
            )}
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create New Service</DialogTitle>
          <DialogDescription>
            Create a custom service for your profile
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Service Name *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter service name"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Category</label>
              <Select value={formData.service_category} onValueChange={(value) => setFormData(prev => ({ ...prev, service_category: value }))}>
                <SelectTrigger>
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

          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe your service"
              className="w-full p-3 border border-input rounded-md resize-none"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Price (€) *</label>
              <Input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                placeholder="e.g., 50.00"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Duration (minutes) *</label>
              <Input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: e.target.value }))}
                placeholder="e.g., 120"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Difficulty Level</label>
              <Select value={formData.difficulty_level} onValueChange={(value) => setFormData(prev => ({ ...prev, difficulty_level: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Tags (comma-separated)</label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                placeholder="e.g., braids, protective, natural"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes about this service"
              className="w-full p-3 border border-input rounded-md resize-none"
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-strandly-brown hover:bg-strandly-brown/90 text-white">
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
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Service</DialogTitle>
          <DialogDescription>
            Update your service details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Service Name *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter service name"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Category</label>
              <Select value={formData.service_category} onValueChange={(value) => setFormData(prev => ({ ...prev, service_category: value }))}>
                <SelectTrigger>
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

          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe your service"
              className="w-full p-3 border border-input rounded-md resize-none"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Price (€) *</label>
              <Input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                placeholder="e.g., 50.00"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium">Duration (minutes) *</label>
              <Input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: e.target.value }))}
                placeholder="e.g., 120"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Difficulty Level</label>
              <Select value={formData.difficulty_level} onValueChange={(value) => setFormData(prev => ({ ...prev, difficulty_level: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Tags (comma-separated)</label>
              <Input
                value={formData.tags}
                onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                placeholder="e.g., braids, protective, natural"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Additional notes about this service"
              className="w-full p-3 border border-input rounded-md resize-none"
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-strandly-brown hover:bg-strandly-brown/90 text-white">
              Update Service
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
