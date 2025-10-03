import { useState, useRef, useEffect } from 'react';
import { MapPin, Navigation, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLocation } from '@/hooks/use-location';

interface LocationInputProps {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect?: (location: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  }) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
}

export const LocationInput = ({
  value,
  onChange,
  onLocationSelect,
  placeholder = "Enter your location",
  className = "",
  required = false
}: LocationInputProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { getCurrentLocation, userLocation } = useLocation();

  // Initialize Google Places Autocomplete
  useEffect(() => {
    if (window.google?.maps?.places && inputRef.current) {
      const autocompleteInstance = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ['geocode'],
        componentRestrictions: { country: ['us', 'gb', 'de', 'fr', 'es', 'it', 'nl', 'be', 'at', 'ch'] }, // European countries
        fields: ['formatted_address', 'geometry', 'address_components']
      });

      autocompleteInstance.addListener('place_changed', () => {
        const place = autocompleteInstance.getPlace();
        if (place.formatted_address) {
          onChange(place.formatted_address);
          
          if (onLocationSelect && place.geometry?.location) {
            // Extract city and country from address components
            let city = '';
            let country = '';
            
            if (place.address_components) {
              for (const component of place.address_components) {
                if (component.types.includes('locality') || component.types.includes('administrative_area_level_1')) {
                  city = component.long_name;
                }
                if (component.types.includes('country')) {
                  country = component.long_name;
                }
              }
            }
            
            onLocationSelect({
              address: place.formatted_address,
              city,
              country,
              latitude: place.geometry.location.lat(),
              longitude: place.geometry.location.lng()
            });
          }
        }
      });

      setAutocomplete(autocompleteInstance);
    }
  }, [onChange, onLocationSelect]);

  const handleCurrentLocation = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      await getCurrentLocation();
      
      if (userLocation) {
        // Use reverse geocoding to get address from coordinates
        if (window.google?.maps) {
          const geocoder = new window.google.maps.Geocoder();
          geocoder.geocode(
            { location: { lat: userLocation.latitude, lng: userLocation.longitude } },
            (results, status) => {
              setIsLoading(false);
              if (status === 'OK' && results && results[0]) {
                const result = results[0];
                onChange(result.formatted_address);
                
                if (onLocationSelect) {
                  // Extract city and country from address components
                  let city = '';
                  let country = '';
                  
                  if (result.address_components) {
                    for (const component of result.address_components) {
                      if (component.types.includes('locality') || component.types.includes('administrative_area_level_1')) {
                        city = component.long_name;
                      }
                      if (component.types.includes('country')) {
                        country = component.long_name;
                      }
                    }
                  }
                  
                  onLocationSelect({
                    address: result.formatted_address,
                    city,
                    country,
                    latitude: userLocation.latitude,
                    longitude: userLocation.longitude
                  });
                }
              } else {
                setError('Could not determine your location. Please try again.');
              }
            }
          );
        } else {
          setError('Google Maps is not loaded. Please try again.');
          setIsLoading(false);
        }
      }
    } catch (err) {
      setError('Could not get your current location. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="relative">
        <Input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none pr-12"
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCurrentLocation}
            disabled={isLoading}
            className="h-8 w-8 p-0 hover:bg-[#6B3F1D]/10 text-[#6B3F1D]"
            title="Use current location"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      
      {error && (
        <p className="text-sm text-red-600 font-body">{error}</p>
      )}
      
      <div className="flex items-center gap-2 text-xs text-[#6B3F1D]/70 font-body">
        <MapPin className="h-3 w-3" />
        <span>Start typing to search locations or click the navigation icon for current location</span>
      </div>
    </div>
  );
};
