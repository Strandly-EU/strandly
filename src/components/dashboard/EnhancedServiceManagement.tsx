import { logger } from '@/utils/logger';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  Scissors,
  Sparkles,
  Settings,
  XCircle
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ServiceTemplateSelector } from './ServiceTemplateSelector';
import { CustomServiceForm } from './CustomServiceForm';
import { ServiceVariationForm } from './ServiceVariationForm';
import { ServiceCard } from './ServiceCard';
import { useServices } from '@/hooks/useServices';
import { StylistWithProfileData } from '@/lib/simple-directus-api';

interface ServiceTemplate {
  id: number;
  name: string;
  description: string;
  basePrice: number;
  duration: number;
  category: string;
  difficulty: string;
  tags: string[];
  isCustomizable: boolean;
}

interface ServiceManagementProps {
  stylistData: StylistWithProfileData;
  onUpdate?: () => void;
}

export const EnhancedServiceManagement: React.FC<ServiceManagementProps> = ({ 
  stylistData, 
  onUpdate 
}) => {
  const [activeTab, setActiveTab] = useState<'templates' | 'custom' | 'variations'>('templates');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [showVariationForm, setShowVariationForm] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ServiceTemplate | null>(null);

  // Debug logging
  logger.debug('🔍 EnhancedServiceManagement: stylistData received:', stylistData);
  logger.debug('🔍 EnhancedServiceManagement: stylistData.stylist:', stylistData?.stylist);
  logger.debug('🔍 EnhancedServiceManagement: stylistData.stylist.id:', stylistData?.stylist?.id);

  // Guard clause to prevent null reference errors
  if (!stylistData?.stylist?.id) {
    logger.debug('❌ EnhancedServiceManagement: Guard clause triggered - stylistData.stylist.id is missing');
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
    deleteService,
    toggleActive
  } = useServices(stylistData.stylist.id);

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
    // Note: service_category not available in SimpleService interface
    const matchesCategory = selectedCategory === 'all';
    return matchesSearch && matchesCategory;
  });

  const handleTemplateSelect = (template: ServiceTemplate) => {
    setSelectedTemplate(template);
    setShowVariationForm(true);
    setShowTemplateSelector(false);
  };

  const handleServiceCreated = () => {
    setShowTemplateSelector(false);
    setShowCustomForm(false);
    setShowVariationForm(false);
    setSelectedTemplate(null);
    onUpdate?.();
  };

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
    return (
      <Card className="bg-background border-red-200 shadow-warm">
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            <XCircle className="w-8 h-8 mx-auto mb-4" />
            <p>Failed to load services. Please try again.</p>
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
              <h2 className="text-2xl font-display font-bold text-foreground">Service Management</h2>
          <p className="text-muted-foreground">Manage your hair styling services and offerings</p>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={() => setShowTemplateSelector(true)}
            className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Choose Template
          </Button>
          <Button
            onClick={() => setShowCustomForm(true)}
            variant="outline"
            className="border-strandly-brown text-strandly-brown hover:bg-strandly-brown hover:text-white"
          >
            <Scissors className="w-4 h-4 mr-2" />
            Create Custom
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search services..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-48">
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
        </CardContent>
      </Card>

      {/* Services Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="custom" className="flex items-center gap-2">
            <Scissors className="w-4 h-4" />
            Custom
          </TabsTrigger>
          <TabsTrigger value="variations" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Variations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices
              .map(service => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onEdit={() => {/* Handle edit */}}
                  onDelete={() => deleteService(service.id)}
                  onToggleActive={(isActive) => toggleActive(service.id, Boolean(isActive))}
                />
              ))}
          </div>
        </TabsContent>

        <TabsContent value="custom" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices
              .map(service => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onEdit={() => {/* Handle edit */}}
                  onDelete={() => deleteService(service.id)}
                  onToggleActive={(isActive) => toggleActive(service.id, Boolean(isActive))}
                />
              ))}
          </div>
        </TabsContent>

        <TabsContent value="variations" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices
              .map(service => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onEdit={() => {/* Handle edit */}}
                  onDelete={() => deleteService(service.id)}
                  onToggleActive={(isActive) => toggleActive(service.id, Boolean(isActive))}
                />
              ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Empty State */}
      {filteredServices.length === 0 && (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-12 text-center">
            <Scissors className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-display text-foreground mb-2">No services found</h3>
            <p className="text-muted-foreground mb-6">
              {searchQuery || selectedCategory !== 'all' 
                ? 'Try adjusting your search or filter criteria.'
                : 'Get started by creating your first service using a template or custom creation.'
              }
            </p>
            <div className="flex gap-2 justify-center">
              <Button
                onClick={() => setShowTemplateSelector(true)}
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Choose Template
              </Button>
              <Button
                onClick={() => setShowCustomForm(true)}
                variant="outline"
                className="border-strandly-brown text-strandly-brown hover:bg-strandly-brown hover:text-white"
              >
                <Scissors className="w-4 h-4 mr-2" />
                Create Custom
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modals */}
      {showTemplateSelector && (
        <ServiceTemplateSelector
          onSelect={handleTemplateSelect}
          onClose={() => setShowTemplateSelector(false)}
        />
      )}

      {showCustomForm && (
        <CustomServiceForm
          onSave={handleServiceCreated}
          onClose={() => setShowCustomForm(false)}
        />
      )}

      {showVariationForm && selectedTemplate && (
        <ServiceVariationForm
          template={selectedTemplate}
          onSave={handleServiceCreated}
          onClose={() => {
            setShowVariationForm(false);
            setSelectedTemplate(null);
          }}
        />
      )}
    </div>
  );
};
