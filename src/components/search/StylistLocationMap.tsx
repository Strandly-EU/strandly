import { logger } from '@/utils/logger';

import React, { useCallback, useState, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { getDirectusAssetUrl } from '@/lib/directus-blog';
import { getDefaultTheme, getMapTypeId } from '@/lib/mapThemes';

import { MapPin } from 'lucide-react';

interface StylistLocationMapProps {
  stylist?: {
    id: number | string;
    name?: string;
    location?: string;
    location_latitude?: number;
    location_longitude?: number;
    latitude?: number;
    longitude?: number;
  };
}

const containerStyle = {
  width: '100%',
  height: '100%'
};

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];

if (!API_KEY) {
  logger.error("❌ Google Maps API key not found. Please set VITE_GOOGLE_MAPS_API_KEY environment variable.");
}

export const StylistLocationMap: React.FC<StylistLocationMapProps> = ({ stylist }) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES
  });

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  // Apply custom styling to map controls
  useEffect(() => {
    if (map) {
      // Add custom CSS for map controls
      const style = document.createElement('style');
      style.textContent = `
        .gm-style .gm-style-iw-c {
          border-radius: 12px !important;
          box-shadow: 0 8px 32px rgba(75, 46, 43, 0.15) !important;
        }
        
        .gm-style .gm-style-iw-tc::after {
          background: #F5E6D3 !important;
        }
        
        .gm-style .gm-style-iw-d {
          border-radius: 12px !important;
        }
        
        .gm-style .gm-control-active {
          background-color: #C9A66B !important;
          border-radius: 8px !important;
          box-shadow: 0 2px 8px rgba(75, 46, 43, 0.2) !important;
        }
        
        .gm-style .gm-control-active:hover {
          background-color: #B8965A !important;
        }
        
        .gm-style .gm-control-active img {
          filter: brightness(0) invert(1) !important;
        }
        
        .gm-style .gm-style-iw {
          border-radius: 12px !important;
        }
        
        .gm-style .gm-style-iw-t {
          border-radius: 12px !important;
        }
        
        /* Custom zoom control styling - transparent background */
        .gm-style .gm-control-active {
          background: transparent !important;
          border: none !important;
          border-radius: 8px !important;
          box-shadow: none !important;
          transition: all 0.3s ease !important;
          width: 40px !important;
          height: 40px !important;
        }
        
        .gm-style .gm-control-active:hover {
          background: rgba(201, 166, 107, 0.1) !important;
          transform: translateY(-1px) !important;
        }
        
        .gm-style .gm-control-active:active {
          transform: translateY(0) !important;
        }
        
        .gm-style .gm-control-active img {
          filter: sepia(1) saturate(2) hue-rotate(30deg) brightness(0.8) !important;
          width: 20px !important;
          height: 20px !important;
        }
        
        /* Map container styling */
        .gm-style {
          border-radius: 12px !important;
          overflow: hidden !important;
        }
        
        /* Info window content styling */
        .gm-style .gm-style-iw-c {
          background: #F5E6D3 !important;
          border: 2px solid #C9A66B !important;
          color: #4B2E2B !important;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
        }
        
        .gm-style .gm-style-iw-d {
          color: #4B2E2B !important;
        }
        
        /* Hide any remaining fullscreen controls */
        .gm-style .gm-fullscreen-control {
          display: none !important;
        }
        
        .gm-style .gm-fullscreen-control-button {
          display: none !important;
        }
        
        /* Hide any other unwanted controls */
        .gm-style .gm-style-cc {
          display: none !important;
        }
      `;
      document.head.appendChild(style);
      
      return () => {
        document.head.removeChild(style);
      };
    }
  }, [map]);

  // Default to Berlin if no coordinates
  const defaultCenter = {
    lat: 52.5200,
    lng: 13.4050
  };

  // Extract coordinates from stylist data
  const lat = stylist?.location_latitude || stylist?.latitude;
  const lng = stylist?.location_longitude || stylist?.longitude;
  
  const center = lat && lng 
    ? { lat, lng }
    : defaultCenter;

  if (loadError) {
    return (
      <div className="w-full h-64 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <MapPin className="h-8 w-8 text-gray-500 mx-auto mb-2" />
          <p className="text-gray-600">Map failed to load</p>
          <p className="text-sm text-gray-500 mt-1">
            {stylist?.location || 'Location not available'}
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-64 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cocoa-brown mx-auto mb-2"></div>
          <p className="text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-64 rounded-lg overflow-hidden">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={15}
        onLoad={onLoad}
        onUnmount={onUnmount}
        mapTypeId={getMapTypeId(getDefaultTheme().mapTypeId)}
        options={{
          styles: getDefaultTheme().styles || [
            {
              featureType: "poi",
              elementType: "labels",
              stylers: [{ visibility: "off" }]
            }
          ],
          disableDefaultUI: false,
          zoomControl: true,
          zoomControlOptions: {
            position: google.maps.ControlPosition.TOP_RIGHT
          },
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
          panControl: false,
          // overviewMapControl: false, // This property doesn't exist in MapOptions
          scaleControl: false,
          rotateControl: false
        }}
      >
        {lat && lng && (
          <Marker
            position={{ lat, lng }}
            title={stylist?.name || 'Stylist Location'}
            icon={{
              url: '/new-strandly-marker.svg',
              scaledSize: new google.maps.Size(90, 90),
              anchor: new google.maps.Point(45, 90)
            }}
          />
        )}
      </GoogleMap>
    </div>
  );
};