import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Autocomplete } from '@react-google-maps/api';
import { getDefaultTheme, getMapTypeId } from '@/lib/mapThemes';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation, Search, Loader2 } from 'lucide-react';
import { logger } from '@/utils/logger';
import { cn } from '@/lib/utils';
import { getCountryFlag, getCountryCode } from '@/lib/location-utils';

const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const mapContainerStyle = {
  width: '100%',
  height: '400px',
  borderRadius: '12px'
};

const defaultCenter = {
  lat: 50.8503, // Brussels, Belgium (central Europe)
  lng: 4.3517
};

export interface LocationData {
  address: string;
  city: string;
  postalCode: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface EnhancedLocationSelectorProps {
  initialAddress?: string;
  initialLatitude?: number;
  initialLongitude?: number;
  onLocationChange: (location: LocationData) => void;
  className?: string;
}

export const EnhancedLocationSelector: React.FC<EnhancedLocationSelectorProps> = ({
  initialAddress = '',
  initialLatitude,
  initialLongitude,
  onLocationChange,
  className
}) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markerPosition, setMarkerPosition] = useState<google.maps.LatLngLiteral | null>(
    initialLatitude && initialLongitude 
      ? { lat: Number(initialLatitude), lng: Number(initialLongitude) }
      : null
  );
  const [address, setAddress] = useState(initialAddress);
  const [postalCode, setPostalCode] = useState<string>('');
  const [country, setCountry] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES
  });

  // Initialize geocoder when Google Maps is loaded
  useEffect(() => {
    if (isLoaded && window.google && !geocoderRef.current) {
      geocoderRef.current = new window.google.maps.Geocoder();
    }
  }, [isLoaded]);

  // Parse address components from Google geocoding result
  const parseAddressComponents = (components: google.maps.GeocoderAddressComponent[], formattedAddress?: string): Partial<LocationData> => {
    const result: Partial<LocationData> = {};
    
    // Helper to find component by type
    const findComponent = (type: string) => components.find(c => c.types.includes(type));
    
    // Country
    const countryComp = findComponent('country');
    if (countryComp) result.country = countryComp.long_name;
    
    // Postal Code
    const postalComp = findComponent('postal_code');
    if (postalComp) result.postalCode = postalComp.long_name;
    
    // City - try multiple field types in order of preference
    const localityComp = findComponent('locality');
    const postalTownComp = findComponent('postal_town');
    const sublocalityComp = findComponent('sublocality');
    const sublocalityLevel1Comp = findComponent('sublocality_level_1');
    const neighborhoodComp = findComponent('neighborhood');
    const adminAreaLevel3Comp = findComponent('administrative_area_level_3');
    const adminAreaLevel2Comp = findComponent('administrative_area_level_2'); // County/district level
    const adminAreaLevel1Comp = findComponent('administrative_area_level_1'); // State/province level
    
    // We prioritize sublocalities first for better local context, like in our global util
    if (sublocalityComp) {
      result.city = sublocalityComp.long_name;
    } else if (sublocalityLevel1Comp) {
      result.city = sublocalityLevel1Comp.long_name;
    } else if (neighborhoodComp) {
      result.city = neighborhoodComp.long_name;
    } else if (localityComp) {
      result.city = localityComp.long_name;
    } else if (postalTownComp) {
      result.city = postalTownComp.long_name;
    } else if (adminAreaLevel3Comp) {
      result.city = adminAreaLevel3Comp.long_name;
    } else if (adminAreaLevel2Comp) {
      result.city = adminAreaLevel2Comp.long_name;
    } else if (adminAreaLevel1Comp) {
      result.city = adminAreaLevel1Comp.long_name;
    }
    
    // Fallback: Extract city and country from formatted address if not found
    // For addresses like "JP6H+MR3, Nairobi, Kenya"
    if (formattedAddress && (!result.city || !result.country)) {
      const parts = formattedAddress.split(',').map(p => p.trim());
      if (parts.length >= 2) {
        // Last part is usually the country
        if (!result.country) {
          result.country = parts[parts.length - 1];
        }
        // Second to last is usually the city (or city + postal code)
        if (!result.city && parts.length >= 2) {
          const cityPart = parts[parts.length - 2];
          // Remove any postal code from the city part (e.g., "Nairobi 00100" -> "Nairobi")
          const cityMatch = cityPart.match(/^([A-Za-z\s]+)/);
          if (cityMatch) {
            result.city = cityMatch[1].trim();
          } else {
            result.city = cityPart;
          }
        }
      }
    }
    
    logger.debug('Parsed address components:', { components, formattedAddress, result });
    return result;
  };


  // Reverse geocode coordinates to get address
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    if (!geocoderRef.current) {
      logger.error('Geocoder not initialized');
      return;
    }

    setIsGeocoding(true);
    try {
      const result = await geocoderRef.current.geocode({ 
        location: { lat, lng } 
      });

      if (result.results && result.results[0]) {
        const place = result.results[0];
        const formattedAddress = place.formatted_address || '';
        const components = parseAddressComponents(place.address_components || [], formattedAddress);
        
        setAddress(formattedAddress);
        setPostalCode(components.postalCode || '');
        setCity(components.city || '');
        setCountry(components.country || '');
        
        const locationData: LocationData = {
          address: formattedAddress,
          city: components.city || '',
          postalCode: components.postalCode || '',
          country: components.country || '',
          latitude: lat,
          longitude: lng
        };
        
        logger.debug('Reverse geocoded location:', locationData);
        onLocationChange(locationData);
      }
    } catch (error) {
      logger.error('Reverse geocoding error:', error);
    } finally {
      setIsGeocoding(false);
    }
  }, [onLocationChange]);

  // Handle autocomplete place selection
  const onPlaceChanged = useCallback(() => {
    if (autocomplete) {
      const place = autocomplete.getPlace();
      
      if (place.geometry?.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        const newPosition = { lat, lng };
        
        setMarkerPosition(newPosition);
        setAddress(place.formatted_address || '');
        
        // Extract address components
        const components = parseAddressComponents(place.address_components || [], place.formatted_address);
        setPostalCode(components.postalCode || '');
        setCity(components.city || '');
        setCountry(components.country || '');
        
        // Pan map to new location
        if (map) {
          map.panTo(newPosition);
          map.setZoom(15);
        }
        

        
        const locationData: LocationData = {
          address: place.formatted_address || '',
          city: components.city || '',
          postalCode: components.postalCode || '',
          country: components.country || '',
          latitude: lat,
          longitude: lng
        };
        
        logger.debug('Selected place:', locationData);
        onLocationChange(locationData);
      }
    }
  }, [autocomplete, map, onLocationChange]);

  // Handle map click to place marker
  const onMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      const newPosition = { lat, lng };
      
      setMarkerPosition(newPosition);
      reverseGeocode(lat, lng);
    }
  }, [reverseGeocode]);

  // Handle marker drag
  const onMarkerDragEnd = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      const newPosition = { lat, lng };
      
      setMarkerPosition(newPosition);
      reverseGeocode(lat, lng);
    }
  }, [reverseGeocode]);

  // Get user's current location
  const getCurrentLocation = useCallback(() => {
    if (navigator.geolocation) {
      setIsGeocoding(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const newPosition = { lat, lng };
          
          setMarkerPosition(newPosition);
          if (map) {
            map.panTo(newPosition);
            map.setZoom(15);
          }
          reverseGeocode(lat, lng);
        },
        (error) => {
          logger.error('Geolocation error:', error);
          setIsGeocoding(false);
        }
      );
    }
  }, [map, reverseGeocode]);

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const onAutocompleteLoad = useCallback((autocomplete: google.maps.places.Autocomplete) => {
    setAutocomplete(autocomplete);
  }, []);

  if (loadError) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4">
          <p className="text-red-600">Error loading Google Maps. Please check your API key and internet connection.</p>
        </CardContent>
      </Card>
    );
  }

  if (!isLoaded) {
    return (
      <Card>
        <CardContent className="p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading map...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Search Input */}
      <div className="space-y-2">
        <Label htmlFor="location-search" className="flex items-center gap-2">
          <Search className="h-4 w-4" />
          Search Location
        </Label>
        <div className="flex gap-2">
          <Autocomplete
            onLoad={onAutocompleteLoad}
            onPlaceChanged={onPlaceChanged}
            className="flex-1"
          >
            <Input
              id="location-search"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Type an address, city, or place name..."
              className="bg-white/50 border-[#4B2E2B]/20 focus:border-[#4B2E2B]"
              disabled={isGeocoding}
            />
          </Autocomplete>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={getCurrentLocation}
            disabled={isGeocoding}
            className="border-[#4B2E2B]/20 hover:bg-[#4B2E2B]/5"
            title="Use my current location"
          >
            {isGeocoding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Search for an address or click on the map to set your location
        </p>
      </div>

      {/* Map */}
      <Card className="overflow-hidden">
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={markerPosition || defaultCenter}
          zoom={markerPosition ? 15 : 6}
          onClick={onMapClick}
          onLoad={onLoad}
          onUnmount={onUnmount}
          mapTypeId={getMapTypeId(getDefaultTheme().mapTypeId)}
          options={{
            styles: getDefaultTheme().styles,
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
          }}
        >
          {markerPosition && (
            <Marker
              position={markerPosition}
              draggable={true}
              onDragEnd={onMarkerDragEnd}
              icon={{
                url: '/new-strandly-marker.svg',
                scaledSize: new window.google.maps.Size(60, 60),
                anchor: new window.google.maps.Point(30, 60)
              }}
            />
          )}
        </GoogleMap>
      </Card>

      {/* Location Preview */}
      {markerPosition && (
        <Card className="bg-[#F5E6D3]/30 border-[#4B2E2B]/20">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#4B2E2B] rounded-full flex-shrink-0">
                <MapPin className="h-4 w-4 text-[#F5E6D3]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#4B2E2B] mb-1">Selected Location</p>
                <div className="space-y-1">
                  <p className="text-xs text-[#4B2E2B]/70 break-words">
                    <span className="font-semibold">Full Address:</span> {(address || 'Loading address...').replace(/\d+\.\d+,\s*-?[\d.]+/g, '').replace(/,\s*,/g, ',').replace(/^\s*,\s*/, '').trim()}
                  </p>
                  <p className="text-xs text-[#4B2E2B] font-bold mt-2">
                    <span className="text-[#4B2E2B]/70 font-medium">Public View:</span> {city || '...'} {postalCode} {getCountryFlag(country)} {getCountryCode(country)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
