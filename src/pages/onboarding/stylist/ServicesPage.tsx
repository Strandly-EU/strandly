import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Clock, 
  Euro, 
  X,
  Save
} from 'lucide-react';
import { useToastSimple } from '@/hooks/use-toast-simple';

interface Service {
  id?: number;
  name: string;
  description: string;
  price: string;
  currency: string;
  price_is_from: boolean;
  duration_minutes: number | null;
  is_active: boolean;
  buffer_time_after?: number | null;
  requires_confirmation: boolean;
  display_order?: number | null;
}

const ServicesPage = () => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToastSimple();
  const [services, setServices] = useState<Service[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Service>({
    name: '',
    description: '',
    price: '',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: null,
    is_active: true,
    buffer_time_after: null,
    requires_confirmation: false,
  });

  useEffect(() => {
    // Load existing services from localStorage
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    if (savedData.services) {
      setServices(savedData.services);
    }
  }, []);

  const handleInputChange = (field: keyof Service, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddService = () => {
    setIsAdding(true);
    setFormData({
      name: '',
      description: '',
      price: '',
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: null,
      is_active: true,
      buffer_time_after: null,
      requires_confirmation: false,
    });
  };

  const handleEditService = (service: Service) => {
    setEditingId(service.id || null);
    setFormData(service);
    setIsAdding(true);
  };

  const handleSaveService = () => {
    // Basic validation
    if (!formData.name.trim()) {
      showError('Service name is required');
      return;
    }
    if (!formData.description.trim()) {
      showError('Service description is required');
      return;
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      showError('Please enter a valid price');
      return;
    }

    const newService: Service = {
      ...formData,
      id: editingId || Date.now(), // Use timestamp as temporary ID
      display_order: services.length,
    };

    let updatedServices: Service[];
    if (editingId) {
      updatedServices = services.map(s => s.id === editingId ? newService : s);
    } else {
      updatedServices = [...services, newService];
    }

    setServices(updatedServices);
    
    // Save to localStorage
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({
      ...savedData,
      services: updatedServices
    }));

    setIsAdding(false);
    setEditingId(null);
    showSuccess(editingId ? 'Service updated successfully!' : 'Service added successfully!');
  };

  const handleDeleteService = (serviceId: number) => {
    if (window.confirm('Are you sure you want to delete this service?')) {
      const updatedServices = services.filter(s => s.id !== serviceId);
      setServices(updatedServices);
      
      // Save to localStorage
      const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      localStorage.setItem('stylistOnboardingData', JSON.stringify({
        ...savedData,
        services: updatedServices
      }));
      
      showSuccess('Service deleted successfully!');
    }
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: null,
      is_active: true,
      buffer_time_after: null,
      requires_confirmation: false,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Save services to localStorage
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ ...savedData, services }));
    
    navigate('/onboarding/stylist/specialties');
  };

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return 'Not set';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };

  const formatPrice = (service: Service) => {
    const prefix = service.price_is_from ? 'From ' : '';
    return `${prefix}${service.currency} ${service.price}`;
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-4xl">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Services</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Services List */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-foreground">Your Services</h3>
                <Button
                  type="button"
                  onClick={handleAddService}
                  className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Service
                </Button>
              </div>

              {services.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No services added yet. Click "Add Service" to get started.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {services.map((service) => (
                    <Card key={service.id} className="bg-background border-strandly-brown/30 shadow-warm">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-lg font-display">{service.name}</CardTitle>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditService(service)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteService(service.id!)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={service.is_active ? "default" : "secondary"}>
                            {service.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                          {service.requires_confirmation && (
                            <Badge variant="outline">Requires Confirmation</Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {service.description}
                        </p>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-1 text-strandly-brown font-semibold">
                            <Euro className="w-4 h-4" />
                            {formatPrice(service)}
                          </div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="w-4 h-4" />
                            {formatDuration(service.duration_minutes)}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Add/Edit Service Form */}
            {isAdding && (
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-lg font-display">
                    {editingId ? 'Edit Service' : 'Add New Service'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">
                        Service Name *
                      </label>
                      <Input
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="e.g., Hair Braiding"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">
                        Currency
                      </label>
                      <select
                        value={formData.currency}
                        onChange={(e) => handleInputChange('currency', e.target.value)}
                        className="w-full p-3 bg-background border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown"
                      >
                        <option value="EUR">EUR (€)</option>
                        <option value="USD">USD ($)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1 block">
                      Description *
                    </label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      placeholder="Describe what this service includes..."
                      rows={3}
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">
                        Price *
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.price}
                        onChange={(e) => handleInputChange('price', e.target.value)}
                        placeholder="0.00"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">
                        Duration (minutes)
                      </label>
                      <Input
                        type="number"
                        min="0"
                        value={formData.duration_minutes || ''}
                        onChange={(e) => handleInputChange('duration_minutes', e.target.value ? parseInt(e.target.value) : null)}
                        placeholder="60"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">
                        Buffer Time (minutes)
                      </label>
                      <Input
                        type="number"
                        min="0"
                        value={formData.buffer_time_after || ''}
                        onChange={(e) => handleInputChange('buffer_time_after', e.target.value ? parseInt(e.target.value) : null)}
                        placeholder="15"
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="price_is_from"
                        checked={formData.price_is_from}
                        onCheckedChange={(checked) => handleInputChange('price_is_from', checked)}
                      />
                      <label htmlFor="price_is_from" className="text-sm text-foreground">
                        Price is "from" this amount
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="requires_confirmation"
                        checked={formData.requires_confirmation}
                        onCheckedChange={(checked) => handleInputChange('requires_confirmation', checked)}
                      />
                      <label htmlFor="requires_confirmation" className="text-sm text-foreground">
                        Requires confirmation
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="is_active"
                        checked={formData.is_active}
                        onCheckedChange={(checked) => handleInputChange('is_active', checked)}
                      />
                      <label htmlFor="is_active" className="text-sm text-foreground">
                        Active
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancel}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSaveService}
                      className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {editingId ? 'Update Service' : 'Add Service'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between">
              <Button
                type="button"
                onClick={() => navigate('/onboarding/stylist/professional')}
                variant="outline"
                className="border-strandly-brown text-strandly-brown hover:bg-strandly-brown/10"
              >
                Back
              </Button>
              <Button
                type="submit"
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
              >
                Next
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ServicesPage;