import React, { useEffect, useState } from 'react';
import { Circle } from '@react-google-maps/api';
import { logger } from '@/utils/logger';
import { geocodePostalCode } from '@/lib/geocoding';

export interface ServiceArea {
  stylistId: number | string;
  stylistName: string;
  postalCodes?: string[];
  radiusKm?: number;
  centerLat?: number;
  centerLng?: number;
  color: string;
}

export interface ServiceAreaOverlayProps {
  serviceAreas: ServiceArea[];
  visible?: boolean;
  onAreaClick?: (stylistId: number | string) => void;
}

// Predefined colors for service areas
const AREA_COLORS = [
  '#4B2E2B', // Cocoa brown
  '#C9A66B', // Gold
  '#8B4513', // Saddle brown
  '#D2691E', // Chocolate
  '#CD853F', // Peru
  '#DEB887', // Burlywood
  '#F4A460', // Sandy brown
  '#DAA520', // Goldenrod
];

export const ServiceAreaOverlay: React.FC<ServiceAreaOverlayProps> = ({
  serviceAreas,
  visible = true,
  onAreaClick
}) => {
  const [geocodedAreas, setGeocodedAreas] = useState<Map<string, { lat: number; lng: number }>>(new Map());

  // Geocode postal codes to get center coordinates
  useEffect(() => {
    const geocodeAreas = async () => {
      const newGeocodedAreas = new Map<string, { lat: number; lng: number }>();

      for (const area of serviceAreas) {
        // Skip if we already have center coordinates
        if (area.centerLat && area.centerLng) {
          newGeocodedAreas.set(
            area.stylistId.toString(),
            { lat: area.centerLat, lng: area.centerLng }
          );
          continue;
        }

        // Geocode the first postal code to get center
        if (area.postalCodes && area.postalCodes.length > 0) {
          try {
            const result = await geocodePostalCode(area.postalCodes[0]);
            if (result) {
              newGeocodedAreas.set(
                area.stylistId.toString(),
                { lat: result.lat, lng: result.lng }
              );
            }
          } catch (error) {
            logger.error('Failed to geocode postal code for service area:', error);
          }
        }
      }

      setGeocodedAreas(newGeocodedAreas);
    };

    if (visible && serviceAreas.length > 0) {
      geocodeAreas();
    }
  }, [serviceAreas, visible]);

  if (!visible) {
    return null;
  }

  return (
    <>
      {serviceAreas.map((area, index) => {
        const center = geocodedAreas.get(area.stylistId.toString());
        if (!center) return null;

        const radius = (area.radiusKm || 10) * 1000; // Convert km to meters
        const color = area.color || AREA_COLORS[index % AREA_COLORS.length];

        return (
          <Circle
            key={area.stylistId}
            center={center}
            radius={radius}
            options={{
              fillColor: color,
              fillOpacity: 0.15,
              strokeColor: color,
              strokeOpacity: 0.4,
              strokeWeight: 2,
              clickable: !!onAreaClick,
              zIndex: 1
            }}
            onClick={() => onAreaClick?.(area.stylistId)}
          />
        );
      })}
    </>
  );
};

/**
 * Helper function to generate service areas from stylists
 */
export function generateServiceAreas(
  stylists: Array<{
    id: number | string;
    first_name?: string;
    last_name?: string;
    business_name?: string;
    location_postal_code?: string;
    service_postal_codes?: string[];
    service_radius_km?: number;
    location_latitude?: number;
    location_longitude?: number;
  }>
): ServiceArea[] {
  return stylists
    .filter(stylist => {
      // Only include stylists with service areas defined
      return (
        stylist.service_postal_codes?.length ||
        stylist.service_radius_km ||
        (stylist.location_latitude && stylist.location_longitude)
      );
    })
    .map((stylist, index) => {
      const name = stylist.business_name || 
        (stylist.first_name && stylist.last_name 
          ? `${stylist.first_name} ${stylist.last_name}`
          : `Stylist ${stylist.id}`);

      return {
        stylistId: stylist.id,
        stylistName: name,
        postalCodes: stylist.service_postal_codes,
        radiusKm: stylist.service_radius_km,
        centerLat: stylist.location_latitude,
        centerLng: stylist.location_longitude,
        color: AREA_COLORS[index % AREA_COLORS.length]
      };
    });
}
