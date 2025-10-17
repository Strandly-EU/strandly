import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Clock, 
  Euro, 
  Star,
  Edit,
  Trash2,
  Calendar,
  User,
  MapPin,
  Globe,
  Scissors,
  Heart,
  Share2
} from 'lucide-react';

interface ServiceDetails {
  id: number;
  name: string;
  description: string;
  price: number | string | null | undefined;
  duration_minutes: number;
  currency: string;
  is_active: boolean;
  buffer_time_after?: number;
  requires_confirmation: boolean;
  price_is_from: boolean;
  display_order?: number;
  cover?: any;
  // Additional service details
  service_category?: string;
  difficulty_level?: string;
  tags?: string[];
  notes?: string;
  // Stylist details
  stylist?: {
    id: number;
    first_name: string;
    last_name: string;
    business_name?: string;
    headline: string;
    bio: string;
    location_address: string;
    phone_number?: string;
    social_instagram?: string;
    social_website?: string;
    ratings: number;
    total_reviews: number;
    is_verified: boolean;
    years_experience?: number;
  };
}

interface ServiceDetailsCardProps {
  service: ServiceDetails;
  onEdit?: (service: ServiceDetails) => void;
  onDelete?: (serviceId: number) => void;
  onBook?: (service: ServiceDetails) => void;
  showStylistInfo?: boolean;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

export const ServiceDetailsCard: React.FC<ServiceDetailsCardProps> = ({
  service,
  onEdit,
  onDelete,
  onBook,
  showStylistInfo = false,
  showActions = true,
  variant = 'default'
}) => {
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };

  const formatPrice = (price: number | string | null | undefined, currency: string, isFrom: boolean) => {
    const prefix = isFrom ? 'From ' : '';
    // Convert price to number and handle invalid values
    let numericPrice: number;
    if (price === null || price === undefined) {
      numericPrice = 0;
    } else if (typeof price === 'string') {
      numericPrice = parseFloat(price);
    } else {
      numericPrice = price;
    }
    const validPrice = isNaN(numericPrice) ? 0 : numericPrice;
    
    // Convert currency code to symbol
    const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : currency;
    
    return `${prefix}${currencySymbol}${validPrice.toFixed(2)}`;
  };

  const getDifficultyColor = (difficulty?: string) => {
    switch (difficulty) {
      case 'Beginner': return 'bg-green-100 text-green-800 border-green-200';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Advanced': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'Braids': return 'bg-purple-100 text-purple-800';
      case 'Twists': return 'bg-blue-100 text-blue-800';
      case 'Locs': return 'bg-orange-100 text-orange-800';
      case 'Natural Hair': return 'bg-green-100 text-green-800';
      case 'Protective Styles': return 'bg-pink-100 text-pink-800';
      case 'Hair Care': return 'bg-cyan-100 text-cyan-800';
      case 'Consultation': return 'bg-indigo-100 text-indigo-800';
      case 'Maintenance': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (variant === 'compact') {
    return (
      <Card className="hover:shadow-md transition-shadow border-strandly-brown/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">{service.name}</h3>
              <p className="text-sm text-muted-foreground line-clamp-1">{service.description}</p>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Euro className="w-4 h-4" />
                <span className="font-medium text-foreground">{formatPrice(service.price, service.currency, service.price_is_from)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{formatDuration(service.duration_minutes)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-lg transition-all duration-200 border-strandly-brown/20 hover:border-strandly-brown/40">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-xl font-display text-foreground mb-2">
              {service.name}
            </CardTitle>
            <p className="text-muted-foreground leading-relaxed">
              {service.description}
            </p>
          </div>
          {service.cover && (
            <div className="ml-4 w-20 h-20 rounded-lg overflow-hidden bg-muted">
              <img 
                src={service.cover} 
                alt={service.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Service Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Euro className="w-5 h-5 text-strandly-brown" />
              <span className="text-2xl font-bold text-foreground">
                {formatPrice(service.price, service.currency, service.price_is_from)}
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-strandly-brown" />
              <span className="text-lg font-medium text-foreground">
                {formatDuration(service.duration_minutes)}
              </span>
              {service.buffer_time_after && (
                <span className="text-sm text-muted-foreground">
                  +{service.buffer_time_after}m buffer
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {service.service_category && (
              <div className="flex items-center gap-2">
                <Scissors className="w-5 h-5 text-strandly-brown" />
                <Badge className={getCategoryColor(service.service_category)}>
                  {service.service_category}
                </Badge>
              </div>
            )}
            
            {service.difficulty_level && (
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-strandly-brown" />
                <Badge className={getDifficultyColor(service.difficulty_level)}>
                  {service.difficulty_level}
                </Badge>
              </div>
            )}
          </div>
        </div>

        {/* Tags */}
        {service.tags && service.tags.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground">Tags</h4>
            <div className="flex flex-wrap gap-2">
              {service.tags.map((tag, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Additional Info */}
        <div className="space-y-2">
          {service.requires_confirmation && (
            <div className="flex items-center gap-2 text-sm text-amber-600">
              <Calendar className="w-4 h-4" />
              <span>Requires confirmation</span>
            </div>
          )}
          
          {service.notes && (
            <div className="space-y-1">
              <h4 className="text-sm font-medium text-foreground">Notes</h4>
              <p className="text-sm text-muted-foreground">{service.notes}</p>
            </div>
          )}
        </div>

        {/* Stylist Information */}
        {showStylistInfo && service.stylist && (
          <div className="border-t pt-4 space-y-3">
            <h4 className="text-sm font-medium text-foreground">Stylist Information</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-strandly-brown" />
                <span className="font-medium">
                  {service.stylist.first_name} {service.stylist.last_name}
                </span>
                {service.stylist.is_verified && (
                  <Badge variant="secondary" className="text-xs">
                    Verified
                  </Badge>
                )}
              </div>
              
              {service.stylist.business_name && (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-strandly-brown" />
                  <span className="text-sm">{service.stylist.business_name}</span>
                </div>
              )}
              
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-strandly-brown" />
                <span className="text-sm">{service.stylist.location_address}</span>
              </div>
              
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-strandly-brown" />
                <span className="text-sm">
                  {service.stylist.ratings.toFixed(1)} ({service.stylist.total_reviews} reviews)
                </span>
              </div>
              
              {service.stylist.years_experience && (
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-strandly-brown" />
                  <span className="text-sm">{service.stylist.years_experience} years experience</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex items-center gap-2 pt-4 border-t">
            {onBook && (
              <Button 
                onClick={() => onBook(service)}
                className="flex-1 bg-strandly-brown hover:bg-strandly-brown/90"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Book Service
              </Button>
            )}
            
            {onEdit && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onEdit(service)}
              >
                <Edit className="w-4 h-4" />
              </Button>
            )}
            
            {onDelete && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onDelete(service.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
            
            <Button variant="outline" size="sm">
              <Share2 className="w-4 h-4" />
            </Button>
            
            <Button variant="outline" size="sm">
              <Heart className="w-4 h-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};


