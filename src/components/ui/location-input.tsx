import { useState, useRef, useEffect, useCallback } from 'react';
import { MapPin, Navigation, Loader2, Map as MapIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useLocation } from '@/hooks/use-location';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { getDefaultTheme, getMapTypeId } from '@/lib/mapThemes';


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

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];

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
  const [showMap, setShowMap] = useState(false);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { getCurrentLocation, userLocation } = useLocation();

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES,
  });

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
    if (markerPosition) {
      map.setCenter(markerPosition);
      map.setZoom(14);
    } else if (userLocation) {
      map.setCenter({ lat: userLocation.latitude, lng: userLocation.longitude });
      map.setZoom(14);
    }
  }, [markerPosition, userLocation]);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const handleMapClick = useCallback(async (event: google.maps.MapMouseEvent) => {
    if (!event.latLng) return;

    const lat = event.latLng.lat();
    const lng = event.latLng.lng();
    setMarkerPosition({ lat, lng });

    if (isLoaded) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results: google.maps.GeocoderResult[] | null, status: google.maps.GeocoderStatus) => {
        if (status === 'OK' && results && results[0]) {
          const result = results[0];
          onChange(result.formatted_address);
          if (onLocationSelect) {
            let city = '';
            let country = '';
            for (const component of result.address_components) {
              if (component.types.includes('locality') || component.types.includes('administrative_area_level_1')) {
                city = component.long_name;
              }
              if (component.types.includes('country')) {
                country = component.long_name;
              }
            }
            onLocationSelect({
              address: result.formatted_address,
              city,
              country,
              latitude: lat,
              longitude: lng
            });
          }
        } else {
          setError(`Geocoder failed due to: ${status}`);
        }
      });
    }
  }, [isLoaded, onChange, onLocationSelect]);

  // Initialize Google Places Autocomplete
  useEffect(() => {
    if (isLoaded && inputRef.current && window.google && window.google.maps && window.google.maps.places) {
      const autocompleteInstance = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ['geocode'],
        componentRestrictions: { country: ['us', 'gb', 'de', 'fr', 'es', 'it', 'nl', 'be', 'at', 'ch'] },
        fields: ['formatted_address', 'geometry', 'address_components']
      });

      autocompleteInstance.addListener('place_changed', () => {
        const place = autocompleteInstance.getPlace();
        if (place.formatted_address) {
          onChange(place.formatted_address);
          
          if (onLocationSelect && place.geometry?.location) {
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
    }
  }, [isLoaded, onChange, onLocationSelect]);

  const handleCurrentLocation = async () => {
    if (!isLoaded || !window.google || !window.google.maps) {
      setError('Location services are not available yet. Please wait a moment and try again.');
      return;
    }
    setIsLoading(true);
    setError(null);
    
    try {
      await getCurrentLocation();
      
      if (userLocation) {
        setMarkerPosition({ lat: userLocation.latitude, lng: userLocation.longitude });
        
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode(
          { location: { lat: userLocation.latitude, lng: userLocation.longitude } },
          (results, status) => {
            setIsLoading(false);
            if (status === 'OK' && results && results[0]) {
              const result = results[0];
              onChange(result.formatted_address);
              
              if (onLocationSelect) {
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
              
              if (map) {
                map.setCenter({ lat: userLocation.latitude, lng: userLocation.longitude });
                map.setZoom(14);
              }
            } else {
              setError('Could not determine your address. Please try again.');
            }
          }
        );
      }
    } catch (err) {
      setError('Could not get your current location. Please enable location services and try again.');
      setIsLoading(false);
    }
  };

  const combinedError = error || (loadError ? 'Failed to load Google Maps.' : null);

  // Show loading state while Google Maps is loading
  if (!isLoaded) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="relative">
          <Input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Loading location services..."
            required={required}
            disabled={true}
            className="w-full p-3 bg-gray-200 border border-gray-300 rounded-md pr-20"
          />
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 font-body">
          <MapPin className="h-3 w-3" />
          <span>Loading location services...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="relative">
        <Input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          disabled={!isLoaded}
          className="w-full p-3 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none pr-20 disabled:bg-gray-200"
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCurrentLocation}
            disabled={isLoading || !isLoaded}
            className="h-8 w-8 p-0 hover:bg-strandly-brown/10 text-strandly-brown"
            title="Use current location"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowMap(!showMap)}
            disabled={!isLoaded}
            className="h-8 w-8 p-0 hover:bg-strandly-brown/10 text-strandly-brown"
            title={showMap ? "Hide map" : "Show map"}
          >
            {showMap ? <X className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      
      {combinedError && (
        <p className="text-sm text-red-600 font-body">{combinedError}</p>
      )}
      
      <div className="flex items-center gap-2 text-xs text-strandly-brown/70 font-body">
        <MapPin className="h-3 w-3" />
        <span>Start typing to search locations, click the navigation icon for current location, or use the map to select a location</span>
      </div>

      {showMap && isLoaded && (
        <Card className="mt-4 shadow-elegant">
          <CardContent className="p-0 h-[300px] sm:h-[400px] rounded-lg overflow-hidden">
            <GoogleMap
              mapContainerStyle={{ width: '100%', height: '100%' }}
              center={markerPosition || userLocation ? { lat: markerPosition?.lat || userLocation?.latitude!, lng: markerPosition?.lng || userLocation?.longitude! } : { lat: 0, lng: 0 }}
              zoom={markerPosition || userLocation ? 14 : 2}
              onLoad={onLoad}
              onUnmount={onUnmount}
              onClick={handleMapClick}
              mapTypeId={getMapTypeId(getDefaultTheme().mapTypeId)}
              options={{
                styles: getDefaultTheme().styles || [
                  {
                    featureType: "poi",
                    elementType: "labels",
                    stylers: [{ visibility: "off" }]
                  }
                ],
                streetViewControl: false,
                mapTypeControl: false,
                fullscreenControl: false,
                zoomControl: true,
              }}
            >
              {markerPosition && <Marker position={markerPosition} />}
            </GoogleMap>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
