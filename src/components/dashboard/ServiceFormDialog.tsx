import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Upload, 
  Clock, 
  Euro, 
  Image as ImageIcon,
  AlertCircle
} from 'lucide-react';
import { SimpleService } from '@/lib/simple-directus-api';

interface ServiceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service?: SimpleService | null;
  onSave: (serviceData: Omit<SimpleService, 'id'>) => Promise<void>;
  loading?: boolean;
}

export const ServiceFormDialog: React.FC<ServiceFormDialogProps> = ({
  open,
  onOpenChange,
  service,
  onSave,
  loading = false
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: '',
    is_active: true,
    buffer_time_after: '',
    requires_confirmation: false,
    display_order: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setFormData({
        name: service.name || '',
        description: service.description || '',
        price: service.price || '',
        currency: service.currency || 'EUR',
        price_is_from: service.price_is_from || false,
        duration_minutes: service.duration_minutes?.toString() || '',
        is_active: service.is_active ?? true,
        buffer_time_after: service.buffer_time_after?.toString() || '',
        requires_confirmation: service.requires_confirmation || false,
        display_order: service.display_order?.toString() || ''
      });
      setCoverPreview(service.cover ? `${import.meta.env.VITE_DIRECTUS_URL || '/api'}/assets/${service.cover}` : null);
    } else {
      // Reset form for new service
      setFormData({
        name: '',
        description: '',
        price: '',
        currency: 'EUR',
        price_is_from: false,
        duration_minutes: '',
        is_active: true,
        buffer_time_after: '',
        requires_confirmation: false,
        display_order: ''
      });
      setCoverImage(null);
      setCoverPreview(null);
    }
    setErrors({});
  }, [service, open]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Service name is required';
    } else if (formData.name.trim().length < 3) {
      newErrors.name = 'Service name must be at least 3 characters';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    if (!formData.price.trim()) {
      newErrors.price = 'Price is required';
    } else {
      const price = parseFloat(formData.price);
      if (isNaN(price) || price < 0) {
        newErrors.price = 'Price must be a valid positive number';
      }
    }

    if (formData.duration_minutes && formData.duration_minutes.trim()) {
      const duration = parseInt(formData.duration_minutes);
      if (isNaN(duration) || duration <= 0) {
        newErrors.duration_minutes = 'Duration must be a positive number';
      }
    }

    if (formData.buffer_time_after && formData.buffer_time_after.trim()) {
      const buffer = parseInt(formData.buffer_time_after);
      if (isNaN(buffer) || buffer < 0) {
        newErrors.buffer_time_after = 'Buffer time must be a positive number';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    logger.debug('📝 Form submitted with data:', formData);
    
    if (!validateForm()) {
      logger.debug('❌ Form validation failed');
      return;
    }

    const serviceData: Omit<SimpleService, 'id'> = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      price: parseFloat(formData.price).toFixed(2),
      currency: formData.currency,
      price_is_from: formData.price_is_from,
      duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
      is_active: formData.is_active,
      buffer_time_after: formData.buffer_time_after ? parseInt(formData.buffer_time_after) : null,
      requires_confirmation: formData.requires_confirmation,
      display_order: formData.display_order ? parseInt(formData.display_order) : null,
      cover: null // Will be handled separately for image upload
    };

    logger.debug('📦 Processed service data:', serviceData);
    await onSave(serviceData);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setCoverPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const formatDurationHelper = (minutes: string) => {
    if (!minutes) return '';
    const mins = parseInt(minutes);
    if (isNaN(mins)) return '';
    if (mins < 60) return `${mins} minutes`;
    const hours = Math.floor(mins / 60);
    const remainingMinutes = mins % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-display text-foreground">
            {service ? 'Edit Service' : 'Add New Service'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Service Name */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium text-foreground">
                Service Name *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="e.g., Braids Installation"
                className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
              />
              {errors.name && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.name}
                </p>
              )}
            </div>

            {/* Currency */}
            <div className="space-y-2">
              <Label htmlFor="currency" className="text-sm font-medium text-foreground">
                Currency
              </Label>
              <Select
                value={formData.currency}
                onValueChange={(value) => setFormData({...formData, currency: value})}
              >
                <SelectTrigger className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium text-foreground">
              Description *
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Describe your service in detail..."
              className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown min-h-[100px]"
            />
            {errors.description && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Price */}
            <div className="space-y-2">
              <Label htmlFor="price" className="text-sm font-medium text-foreground">
                Price *
              </Label>
              <div className="relative">
                <Euro className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({...formData, price: e.target.value})}
                  placeholder="0.00"
                  className="pl-10 bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              </div>
              {errors.price && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.price}
                </p>
              )}
            </div>

            {/* Duration */}
            <div className="space-y-2">
              <Label htmlFor="duration_minutes" className="text-sm font-medium text-foreground">
                Duration (minutes)
              </Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="duration_minutes"
                  type="number"
                  min="1"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({...formData, duration_minutes: e.target.value})}
                  placeholder="60"
                  className="pl-10 bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              </div>
              {formData.duration_minutes && (
                <p className="text-xs text-muted-foreground">
                  {formatDurationHelper(formData.duration_minutes)}
                </p>
              )}
              {errors.duration_minutes && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.duration_minutes}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Buffer Time */}
            <div className="space-y-2">
              <Label htmlFor="buffer_time_after" className="text-sm font-medium text-foreground">
                Buffer Time After (minutes)
              </Label>
              <Input
                id="buffer_time_after"
                type="number"
                min="0"
                value={formData.buffer_time_after}
                onChange={(e) => setFormData({...formData, buffer_time_after: e.target.value})}
                placeholder="15"
                className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
              />
              {errors.buffer_time_after && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.buffer_time_after}
                </p>
              )}
            </div>

            {/* Display Order */}
            <div className="space-y-2">
              <Label htmlFor="display_order" className="text-sm font-medium text-foreground">
                Display Order
              </Label>
              <Input
                id="display_order"
                type="number"
                min="0"
                value={formData.display_order}
                onChange={(e) => setFormData({...formData, display_order: e.target.value})}
                placeholder="1"
                className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
              />
            </div>
          </div>

          {/* Cover Image Upload */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">
              Cover Image
            </Label>
            <Card className="border-strandly-brown/30">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  {coverPreview ? (
                    <img
                      src={coverPreview}
                      alt="Cover preview"
                      className="w-16 h-16 object-cover rounded-lg border border-strandly-brown/20"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-strandly-brown/10 rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                      id="cover-upload"
                    />
                    <label
                      htmlFor="cover-upload"
                      className="inline-flex items-center gap-2 px-3 py-2 bg-strandly-brown/10 text-strandly-brown rounded-lg hover:bg-strandly-brown/20 transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      {coverImage ? 'Change Image' : 'Upload Image'}
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">
                      Recommended: 400x300px or similar aspect ratio
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Toggle Options */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm font-medium text-foreground">
                  Price is "From" amount
                </Label>
                <p className="text-xs text-muted-foreground">
                  Show "From €X" instead of "€X"
                </p>
              </div>
              <Switch
                checked={formData.price_is_from}
                onCheckedChange={(checked) => setFormData({...formData, price_is_from: checked})}
                className="data-[state=checked]:bg-strandly-brown"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm font-medium text-foreground">
                  Requires Confirmation
                </Label>
                <p className="text-xs text-muted-foreground">
                  Client must confirm before booking
                </p>
              </div>
              <Switch
                checked={formData.requires_confirmation}
                onCheckedChange={(checked) => setFormData({...formData, requires_confirmation: checked})}
                className="data-[state=checked]:bg-strandly-brown"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-sm font-medium text-foreground">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Service is available for booking
                </p>
              </div>
              <Switch
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({...formData, is_active: checked})}
                className="data-[state=checked]:bg-strandly-brown"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-strandly-brown/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  {service ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                service ? 'Update Service' : 'Create Service'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
