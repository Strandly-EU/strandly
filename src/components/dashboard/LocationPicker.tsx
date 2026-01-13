import React, { useCallback, useEffect, useState } from 'react';
import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Map, MapPin, Navigation, Loader2 } from 'lucide-react';
import { useLocation } from '@/hooks/use-location';
import useGoogleMaps from '@/hooks/useGoogleMaps';
import { getDefaultTheme, getMapTypeId } from '@/lib/mapThemes';

export interface PickedLocation {
  address: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface LocationPickerProps {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect?: (location: PickedLocation) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

const containerStyle = { width: '100%', height: '300px' } as const;
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  onLocationSelect,
  placeholder = 'Enter your business location',
  required,
  className = ''
}) => {
  const [showMap, setShowMap] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({ lat: 51.5074, lng: -0.1278 });
  const [marker, setMarker] = useState<{ lat: number; lng: number } | null>(null);

  const { loaded: isGoogleLoaded } = useGoogleMaps();
  const { isLoaded: isMapLoaded } = useJsApiLoader({ id: 'google-map-script', googleMapsApiKey: API_KEY, libraries: LIBRARIES });
  const { getCurrentLocation, userLocation } = useLocation();

  // Autocomplete wiring
  useEffect(() => {
    if (!isGoogleLoaded) return;
    const input = document.getElementById('location-input') as HTMLInputElement | null;
    if (!input) return;

    const ac = new window.google.maps.places.Autocomplete(input, {
      types: ['geocode', 'establishment'],
      fields: ['formatted_address', 'geometry', 'address_components']
    });
    ac.addListener('place_changed', () => {
      const place = ac.getPlace();
      if (!place || !place.formatted_address || !place.geometry?.location) return;
      onChange(place.formatted_address);
      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      setCenter({ lat, lng });
      setMarker({ lat, lng });

      if (onLocationSelect) {
        let city = '';
        let country = '';
        for (const c of place.address_components || []) {
          if (c.types.includes('locality') || c.types.includes('administrative_area_level_1')) city = c.long_name;
          if (c.types.includes('country')) country = c.long_name;
        }
        onLocationSelect({ address: place.formatted_address, city, country, latitude: lat, longitude: lng });
      }
    });
  }, [isGoogleLoaded, onChange, onLocationSelect]);

  const handleCurrent = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await getCurrentLocation();
      if (!userLocation || !isGoogleLoaded) return;
      const { latitude: lat, longitude: lng } = userLocation;
      setCenter({ lat, lng });
      setMarker({ lat, lng });
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results: google.maps.GeocoderResult[] | null, status: google.maps.GeocoderStatus) => {
        setIsLoading(false);
        if (status === 'OK' && results && results[0]) {
          const formatted = results[0].formatted_address;
          onChange(formatted);
          if (onLocationSelect) {
            let city = '';
            let country = '';
            for (const c of results[0].address_components || []) {
              if (c.types.includes('locality') || c.types.includes('administrative_area_level_1')) city = c.long_name;
              if (c.types.includes('country')) country = c.long_name;
            }
            onLocationSelect({ address: formatted, city, country, latitude: lat, longitude: lng });
          }
        } else {
          setError('Unable to get current location. Try again.');
        }
      });
    } catch (e) {
      setIsLoading(false);
      setError('Unable to get current location.');
    }
  };

  const handleMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (!e.latLng || !isGoogleLoaded) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    setMarker({ lat, lng });
    setCenter({ lat, lng });

    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results: google.maps.GeocoderResult[] | null, status: google.maps.GeocoderStatus) => {
      if (status === 'OK' && results && results[0]) {
        const formatted = results[0].formatted_address;
        onChange(formatted);
        if (onLocationSelect) {
          let city = '';
          let country = '';
          for (const c of results[0].address_components || []) {
            if (c.types.includes('locality') || c.types.includes('administrative_area_level_1')) city = c.long_name;
            if (c.types.includes('country')) country = c.long_name;
          }
          onLocationSelect({ address: formatted, city, country, latitude: lat, longitude: lng });
        }
      }
    });
  }, [isGoogleLoaded, onChange, onLocationSelect]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="location-input" className="text-sm font-medium text-foreground flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          <span>Business Location{required ? ' *' : ''}</span>
        </Label>
        <Input
          id="location-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className={`bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown ${className}`}
        />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCurrent} disabled={isLoading} className="flex items-center gap-2">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            <span>Current Location</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowMap(!showMap)} className="flex items-center gap-2">
            <Map className="w-4 h-4" />
            <span>{showMap ? 'Hide Map' : 'Show Map'}</span>
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">Search, use current location, or click on map to pick a point.</p>
      </div>

      {showMap && isMapLoaded && (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-display font-semibold text-foreground">Select Location on Map</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <GoogleMap
              mapContainerStyle={containerStyle}
              center={center}
              zoom={marker ? 15 : 10}
              onClick={handleMapClick}
              mapTypeId={getMapTypeId(getDefaultTheme().mapTypeId)}
              options={{ 
                styles: getDefaultTheme().styles,
                streetViewControl: false, 
                mapTypeControl: false, 
                fullscreenControl: false 
              }}
            >
              {marker && (
                <Marker 
                  position={marker}
                  icon={{
                    url: '/new-strandly-marker.svg',
                    scaledSize: new window.google.maps.Size(60, 60),
                    anchor: new window.google.maps.Point(30, 60)
                  }}
                />
              )}
            </GoogleMap>
          </CardContent>
        </Card>
      )}
    </div>
  );
};


