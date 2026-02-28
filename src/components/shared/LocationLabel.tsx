import React from 'react';
import { MapPin } from 'lucide-react';
import { useReverseGeocode } from '@/hooks/useReverseGeocode';
import { formatStylistLocation } from '@/lib/location-utils';
import { cn } from '@/lib/utils';

interface LocationLabelProps {
  latitude?: number | string;
  longitude?: number | string;
  city?: string;
  country?: string;
  postalCode?: string;
  className?: string;
  iconClassName?: string;
  showIcon?: boolean;
  animate?: boolean;
  onLocationClick?: (e: React.MouseEvent) => void;
}

/**
 * Standardized component for displaying a stylist's location.
 * Automatically handles reverse geocoding if data is missing but coordinates exist.
 * Ensures the format "City 10115, 🇩🇪 DE" is consistently applied.
 */
export const LocationLabel: React.FC<LocationLabelProps> = ({
  latitude,
  longitude,
  city: existingCity,
  country: existingCountry,
  postalCode: existingPostalCode,
  className,
  iconClassName,
  showIcon = true,
  animate = true,
  onLocationClick,
}) => {
  const geocoded = useReverseGeocode({
    latitude: typeof latitude === 'string' ? parseFloat(latitude) : latitude,
    longitude: typeof longitude === 'string' ? parseFloat(longitude) : longitude,
    existingCity,
    existingCountry,
    existingPostalCode,
  });

  const locationStr = formatStylistLocation({
    location_city: geocoded.city,
    location_country: geocoded.country,
    location_postal_code: geocoded.postalCode,
  });

  if (!locationStr) return null;

  return (
    <div 
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full",
        "text-[10px] font-bold tracking-tight text-strandly-brown bg-[#FDF8F3] border border-strandly-brown/10 shadow-sm",
        "hover:shadow-md transition-all duration-300",
        animate && "animate-in fade-in slide-in-from-left-2 duration-700",
        className
      )}
      onClick={onLocationClick}
    >
      {showIcon && <MapPin className={cn("w-3 h-3 shrink-0 text-strandly-brown", iconClassName)} />}
      <span className="truncate">{locationStr}</span>
    </div>
  );
};
