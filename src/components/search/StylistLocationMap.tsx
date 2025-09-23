import { useCallback, useEffect, useState } from "react";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { MapPin } from "lucide-react";
import { MapThemeToggle } from "@/components/map/MapThemeToggle";
import { mapThemes, MapTheme, getDefaultTheme, getMapTypeId } from "@/lib/mapThemes";

const containerStyle = {
  width: '100%',
  height: '100%'
};

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4";
const LIBRARIES = ['places'] as const;

console.log("🔑 StylistLocationMap - API Key:", API_KEY);
console.log("🔑 StylistLocationMap - Env var:", import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

interface StylistLocationMapProps {
  stylist: any;
}

export const StylistLocationMap = ({ stylist }: StylistLocationMapProps) => {
  const [map, setMap] = useState(null);
  const [currentTheme, setCurrentTheme] = useState<MapTheme>(getDefaultTheme());
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES
  });

  useEffect(() => {
    if (loadError) {
      console.error("🗺️ StylistLocationMap - Google Maps load error:", loadError);
    }
  }, [loadError]);

  useEffect(() => {
    console.log("🗺️ StylistLocationMap - Stylist:", stylist);
    console.log("🗺️ StylistLocationMap - API Key:", API_KEY ? "✅ Present" : "❌ Missing");
  }, [stylist]);

  const onLoad = useCallback(function callback(map) {
    setMap(map);
    console.log("🗺️ StylistLocationMap - Map loaded");
  }, []);

  const onUnmount = useCallback(function callback(map) {
    setMap(null);
    console.log("🗺️ StylistLocationMap - Map unmounted");
  }, []);

  const handleThemeChange = useCallback((theme: MapTheme) => {
    setCurrentTheme(theme);
    if (map) {
      const mapTypeId = getMapTypeId(theme.mapTypeId);
      if (mapTypeId) {
        map.setMapTypeId(mapTypeId);
      }
      if (theme.styles) {
        map.setOptions({ styles: theme.styles });
      }
    }
  }, [map]);

  if (loadError) {
    console.error("🗺️ Google Maps load error:", loadError);
    return (
      <div className="w-full h-48 bg-gradient-to-br from-warm-white to-warm-beige flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-xl">
        <MapPin className="h-6 w-6 text-cocoa-brown mb-2" />
        <span className="font-display text-sm text-foreground">Map Unavailable</span>
        <span className="font-body text-xs text-muted-foreground">
          {loadError.message?.includes('BillingNotEnabled') 
            ? 'Google Maps billing not enabled. Please contact support.'
            : `Failed to load map: ${loadError.message}`
          }
        </span>
      </div>
    );
  }

  // Additional check to ensure Google Maps is fully loaded
  if (!isLoaded || !window.google?.maps) {
    return (
      <div className="w-full h-48 flex items-center justify-center bg-muted rounded-xl">
        <p className="text-muted-foreground">Loading Google Maps...</p>
      </div>
    );
  }

  // Use stylist coordinates if available, otherwise use default London coordinates
  const lat = parseFloat(stylist?.location_latitude) || 51.5074;
  const lng = parseFloat(stylist?.location_longitude) || -0.1278;
  
  console.log(`🗺️ StylistLocationMap - Rendering map for ${stylist?.name}: lat=${lat}, lng=${lng}`);

  return (
    <div className="w-full h-48 relative rounded-xl overflow-hidden">
      <MapThemeToggle 
        currentTheme={currentTheme}
        onThemeChange={handleThemeChange}
      />
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={{ lat, lng }}
        zoom={15}
        onLoad={onLoad}
        onUnmount={onUnmount}
        mapTypeId={getMapTypeId(currentTheme.mapTypeId)}
        options={{
          styles: currentTheme.styles || [
            {
              "featureType": "poi",
              "stylers": [
                { "visibility": "off" }
              ]
            },
            {
              "featureType": "road",
              "elementType": "labels",
              "stylers": [
                { "visibility": "off" }
              ]
            }
          ],
          zoomControl: true,
          mapTypeControl: true,
          scaleControl: true,
          streetViewControl: true,
          rotateControl: true,
          fullscreenControl: true,
          gestureHandling: 'greedy'
        }}
        onError={(error) => {
          console.error("🗺️ Google Maps render error:", error);
        }}
      >
        <Marker
          position={{ lat, lng }}
          title={stylist?.name || `Stylist ${stylist?.id}`}
          icon={window.google?.maps ? {
            url: '/strandly-marker.svg',
            scaledSize: new window.google.maps.Size(60, 60),
            anchor: new window.google.maps.Point(30, 60)
          } : undefined}
        />
        
        {/* Location Info Overlay */}
        <div className="absolute top-2 left-2 right-2 z-10">
          <div className="bg-[#F5E6D3]/90 backdrop-blur-[15px] border border-[#4B2E2B]/30 rounded-xl px-3 py-2 shadow-lg">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#4B2E2B]" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#4B2E2B] truncate">
                  {stylist?.name || 'Stylist Location'}
                </p>
                <p className="text-xs text-[#4B2E2B]/70 truncate">
                  {stylist?.location_city && stylist?.location_country 
                    ? `${stylist.location_city}, ${stylist.location_country}`
                    : stylist?.location_city || stylist?.location_country || 'Location Available'
                  }
                </p>
              </div>
            </div>
          </div>
        </div>
      </GoogleMap>
    </div>
  );
};
