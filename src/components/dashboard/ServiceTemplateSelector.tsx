import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Clock, 
  Euro, 
  XCircle,
  Sparkles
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

interface ServiceTemplateSelectorProps {
  onSelect: (template: ServiceTemplate) => void;
  onClose: () => void;
}

export const ServiceTemplateSelector: React.FC<ServiceTemplateSelectorProps> = ({
  onSelect,
  onClose
}) => {
  const [templates, setTemplates] = useState<ServiceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      // Fetch all services that contain "Template" in the name
      const response = await fetch('https://strandly.onrender.com/items/services?filter%5Bname%5D%5B_contains%5D=Template&sort=name', {
        headers: {
          'Authorization': 'Bearer SaZtatGbxnRsbcY5iSoXc9m8OEttQZjE',
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const templateData = data.data.map((service: any) => {
          // Categorize based on service name
          let category = 'Hair Styling';
          if (service.name?.includes('Braids') || service.name?.includes('Cornrows')) {
            category = 'Braids';
          } else if (service.name?.includes('Twists') || service.name?.includes('Twist')) {
            category = 'Twists';
          } else if (service.name?.includes('Locs') || service.name?.includes('Locs')) {
            category = 'Locs';
          } else if (service.name?.includes('Consultation')) {
            category = 'Consultation';
          } else if (service.name?.includes('Wash') || service.name?.includes('Style')) {
            category = 'Hair Care';
          } else if (service.name?.includes('Maintenance')) {
            category = 'Maintenance';
          }

          // Determine difficulty based on service name
          let difficulty = 'Intermediate';
          if (service.name?.includes('Consultation') || service.name?.includes('Wash')) {
            difficulty = 'Beginner';
          } else if (service.name?.includes('Goddess') || service.name?.includes('Senegalese')) {
            difficulty = 'Advanced';
          }

          return {
            id: service.id,
            name: service.name,
            description: service.description || 'Professional hair styling service',
            basePrice: parseFloat(service.price) || 0,
            duration: service.duration_minutes || 60,
            category: category,
            difficulty: difficulty,
            tags: [], // No tags field yet
            isCustomizable: true
          };
        });
        setTemplates(templateData);
      } else {
        logger.error('Failed to fetch templates:', response.status);
        // Fallback: create some default templates
        setTemplates([
          {
            id: 1,
            name: 'Box Braids (Small) - Template',
            description: 'Small box braids for a neat, professional look. Perfect for protective styling.',
            basePrice: 100,
            duration: 300,
            category: 'Braids',
            difficulty: 'Intermediate',
            tags: ['protective', 'professional'],
            isCustomizable: true
          },
          {
            id: 2,
            name: 'Twists (Two-Strand) - Template',
            description: 'Classic two-strand twists for natural hair protection and style versatility.',
            basePrice: 70,
            duration: 200,
            category: 'Twists',
            difficulty: 'Beginner',
            tags: ['natural', 'versatile'],
            isCustomizable: true
          }
        ]);
      }
    } catch (error) {
      logger.error('Failed to fetch templates:', error);
      // Fallback templates
      setTemplates([
        {
          id: 1,
          name: 'Box Braids (Small) - Template',
          description: 'Small box braids for a neat, professional look. Perfect for protective styling.',
          basePrice: 100,
          duration: 300,
          category: 'Braids',
          difficulty: 'Intermediate',
          tags: ['protective', 'professional'],
          isCustomizable: true
        }
      ]);
    } finally {
      setLoading(false);
    }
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
  const difficulties = ['all', 'Beginner', 'Intermediate', 'Advanced'];

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'all' || template.difficulty === selectedDifficulty;
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'Advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };

  if (loading) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Choose Service Template
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 animate-spin rounded-full border-4 border-strandly-brown border-t-transparent mx-auto mb-4" />
              <p className="text-muted-foreground">Loading templates...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Choose Service Template
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Select a professional template to customize for your services
          </p>
        </DialogHeader>

        {/* Search and Filters */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search templates..."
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
            <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                {difficulties.map(difficulty => (
                  <SelectItem key={difficulty} value={difficulty}>
                    {difficulty === 'all' ? 'All Levels' : difficulty}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Templates Grid */}
        <div className="overflow-y-auto max-h-96">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTemplates.map(template => (
              <Card 
                key={template.id} 
                className="cursor-pointer hover:shadow-lg transition-shadow border-strandly-brown/20 hover:border-strandly-brown/40"
                onClick={() => onSelect(template)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-foreground">{template.name}</h3>
                    <Badge className={getDifficultyColor(template.difficulty)}>
                      {template.difficulty}
                    </Badge>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {template.description}
                  </p>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                    <div className="flex items-center gap-1">
                      <Euro className="w-4 h-4" />
                      <span className="font-medium text-foreground">€{template.basePrice}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{formatDuration(template.duration)}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">
                      {template.category}
                    </Badge>
                    {template.isCustomizable && (
                      <Badge variant="secondary" className="text-xs">
                        Customizable
                      </Badge>
                    )}
                  </div>
                  
                  {template.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {template.tags.slice(0, 3).map(tag => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {template.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{template.tags.length - 3} more
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {filteredTemplates.length === 0 && (
          <div className="text-center py-8">
            <XCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No templates found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
