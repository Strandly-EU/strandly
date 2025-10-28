import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Save,
  X,
  Clock,
  Euro,
  Sparkles,
  Layers
} from 'lucide-react';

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

interface ServiceVariationFormProps {
  template: ServiceTemplate;
  onSave: (variation: any) => void;
  onClose: () => void;
}

export const ServiceVariationForm: React.FC<ServiceVariationFormProps> = ({
  template,
  onSave,
  onClose
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: 0,
    duration: 0,
    category: '',
    difficulty: '',
    tags: [] as string[],
    isActive: true,
    notes: '',
    variationType: 'price', // 'price', 'duration', 'both', 'custom'
    customizations: [] as string[]
  });
  const [newTag, setNewTag] = useState('');
  const [newCustomization, setNewCustomization] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Initialize with template data
    setFormData({
      name: `${template.name} - Custom`,
      description: template.description,
      price: template.basePrice,
      duration: template.duration,
      category: template.category,
      difficulty: template.difficulty,
      tags: [...template.tags],
      isActive: true,
      notes: '',
      variationType: 'price',
      customizations: []
    });
  }, [template]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const addCustomization = () => {
    if (newCustomization.trim() && !formData.customizations.includes(newCustomization.trim())) {
      setFormData(prev => ({
        ...prev,
        customizations: [...prev.customizations, newCustomization.trim()]
      }));
      setNewCustomization('');
    }
  };

  const removeCustomization = (customizationToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      customizations: prev.customizations.filter(c => c !== customizationToRemove)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.currentTarget.id === 'newTag') {
        addTag();
      } else if (e.currentTarget.id === 'newCustomization') {
        addCustomization();
      }
    }
  };

  const handleVariationTypeChange = (type: string) => {
    setFormData(prev => ({
      ...prev,
      variationType: type,
      // Reset to template values when changing type
      price: template.basePrice,
      duration: template.duration,
      name: type === 'custom' ? `${template.name} - Custom` : `${template.name} - ${type.charAt(0).toUpperCase() + type.slice(1)}`
    }));
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.description.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      const variation = {
        ...formData,
        service_type: 'variation',
        created_from_template: template.id,
        price: parseFloat(formData.price.toString()),
        duration_minutes: parseInt(formData.duration.toString()),
        service_category: formData.category,
        difficulty_level: formData.difficulty,
        is_customizable: true,
        status: formData.isActive ? 'active' : 'inactive',
        variation_type: formData.variationType,
        customizations: formData.customizations
      };

      await onSave(variation);
    } catch (error) {
      logger.error('Failed to save service variation:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const categories = ['Braids', 'Twists', 'Locs', 'Natural Hair', 'Protective Styles', 'Hair Care', 'Consultation'];
  const difficulties = ['Beginner', 'Intermediate', 'Advanced'];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'Advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="w-5 h-5" />
            Create Service Variation
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Create a variation of the selected template
          </p>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[60vh] space-y-6">
          {/* Template Preview */}
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-strandly-brown" />
                <span className="text-sm font-medium">Based on template:</span>
              </div>
              <h4 className="font-semibold text-foreground">{template.name}</h4>
              <p className="text-sm text-muted-foreground mb-3">{template.description}</p>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Euro className="w-4 h-4" />
                  <span>€{template.basePrice}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{template.duration}m</span>
                </div>
                <Badge className={getDifficultyColor(template.difficulty)}>
                  {template.difficulty}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Variation Type */}
          <div className="space-y-2">
            <Label>Variation Type</Label>
            <Select value={formData.variationType} onValueChange={handleVariationTypeChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select variation type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="price">Price Variation</SelectItem>
                <SelectItem value="duration">Duration Variation</SelectItem>
                <SelectItem value="both">Price & Duration Variation</SelectItem>
                <SelectItem value="custom">Custom Variation</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Service Details */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Service Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter service name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(category => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe your service variation"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price (€) *</Label>
                <div className="relative">
                  <Euro className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => handleInputChange('price', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="pl-10"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="duration"
                    type="number"
                    value={formData.duration}
                    onChange={(e) => handleInputChange('duration', parseInt(e.target.value) || 0)}
                    placeholder="0"
                    className="pl-10"
                    min="0"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty Level *</Label>
                <Select value={formData.difficulty} onValueChange={(value) => handleInputChange('difficulty', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    {difficulties.map(difficulty => (
                      <SelectItem key={difficulty} value={difficulty}>
                        {difficulty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Customizations */}
            <div className="space-y-2">
              <Label>Customizations</Label>
              <div className="flex gap-2">
                <Input
                  id="newCustomization"
                  value={newCustomization}
                  onChange={(e) => setNewCustomization(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Add a customization (e.g., 'Extra styling', 'Premium products')"
                  className="flex-1"
                />
                <Button type="button" onClick={addCustomization} variant="outline" size="sm">
                  Add
                </Button>
              </div>
              {formData.customizations.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.customizations.map(customization => (
                    <Badge key={customization} variant="secondary" className="flex items-center gap-1">
                      {customization}
                      <button
                        type="button"
                        onClick={() => removeCustomization(customization)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  id="newTag"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Add a tag"
                  className="flex-1"
                />
                <Button type="button" onClick={addTag} variant="outline" size="sm">
                  Add
                </Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map(tag => (
                    <Badge key={tag} variant="outline" className="flex items-center gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Additional Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Any special instructions or requirements for this variation..."
                rows={2}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!formData.name.trim() || !formData.description.trim() || isLoading}
            className="bg-strandly-brown hover:bg-strandly-brown/90"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Create Variation
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
