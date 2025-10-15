import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Edit, 
  Trash2, 
  Clock, 
  Euro, 
  Image as ImageIcon,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { SimpleService } from '@/lib/simple-directus-api';

interface ServiceCardProps {
  service: SimpleService;
  onEdit: (service: SimpleService) => void;
  onDelete: (serviceId: number) => void;
  onToggleActive: (serviceId: number, isActive: boolean) => void;
  isDeleting?: boolean;
  isToggling?: boolean;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  onEdit,
  onDelete,
  onToggleActive,
  isDeleting = false,
  isToggling = false
}) => {
  const formatDuration = (minutes: number | null) => {
    if (!minutes) return 'Not set';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  const formatPrice = (price: string, currency: string, priceIsFrom: boolean) => {
    const formattedPrice = parseFloat(price).toFixed(2);
    const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : '£';
    return priceIsFrom ? `From ${currencySymbol}${formattedPrice}` : `${currencySymbol}${formattedPrice}`;
  };

  return (
    <Card className="bg-background border-strandly-brown/30 shadow-warm hover:shadow-elegant transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-display text-foreground mb-1">{service.name}</h3>
            <div className="flex items-center gap-2">
              <Badge 
                variant={service.is_active ? 'default' : 'secondary'}
                className="text-xs"
              >
                {service.is_active ? 'Active' : 'Inactive'}
              </Badge>
              {service.requires_confirmation && (
                <Badge variant="outline" className="text-xs">
                  Requires Confirmation
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={service.is_active}
              onCheckedChange={(checked) => onToggleActive(service.id, checked)}
              disabled={isToggling}
              className="data-[state=checked]:bg-strandly-brown disabled:opacity-50"
            />
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {service.description}
        </p>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Euro className="w-4 h-4 text-strandly-brown" />
            <span className="text-sm font-medium text-foreground">
              {formatPrice(service.price, service.currency, service.price_is_from)}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-strandly-brown" />
            <span className="text-sm text-muted-foreground">
              {formatDuration(service.duration_minutes)}
            </span>
          </div>
        </div>

        {service.buffer_time_after && (
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              +{service.buffer_time_after}min buffer
            </span>
          </div>
        )}

        {service.cover && (
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Has cover image</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-strandly-brown/10">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(service)}
              className="flex items-center gap-1"
            >
              <Edit className="w-3 h-3" />
              Edit
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(service.id)}
              disabled={isDeleting}
              className="flex items-center gap-1 text-destructive hover:text-destructive disabled:opacity-50"
            >
              {isDeleting ? (
                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Trash2 className="w-3 h-3" />
              )}
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
          
          <div className="flex items-center gap-1">
            {service.is_active ? (
              <CheckCircle className="w-4 h-4 text-green-600" />
            ) : (
              <XCircle className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
