import { useState, useEffect } from 'react';
import { reverseGeocodeLocation } from '@/lib/location-utils';

interface ReverseGeocodeResult {
  city?: string;
  country?: string;
  postalCode?: string;
}

/**
 * React hook to reverse-geocode coordinates and fill in missing location data.
 * 
 * Only triggers geocoding when one of the key fields (city, country) is missing
 * but coordinates are available. Caches results to avoid redundant API calls.
 */
export function useReverseGeocode(params: {
  latitude?: number;
  longitude?: number;
  existingCity?: string;
  existingCountry?: string;
  existingPostalCode?: string;
}): ReverseGeocodeResult & { isGeocoding: boolean } {
  const { latitude, longitude, existingCity, existingCountry, existingPostalCode } = params;
  
  const [geocodedData, setGeocodedData] = useState<ReverseGeocodeResult>({});
  const [isGeocoding, setIsGeocoding] = useState(false);

  const needsGeocoding = 
    (!existingCity || !existingCountry) && 
    latitude !== undefined && latitude !== null && latitude !== 0 &&
    longitude !== undefined && longitude !== null && longitude !== 0;

  useEffect(() => {
    if (!needsGeocoding) {
      setGeocodedData({});
      return;
    }

    let cancelled = false;

    const doGeocode = async (retryCount = 0) => {
      // Small check for if Google Maps script is actually available
      if (typeof google === 'undefined' || !google.maps) {
        if (retryCount < 10 && !cancelled) {
          // Retry slightly later if not loaded yet (Google maps lazy loading)
          setTimeout(() => doGeocode(retryCount + 1), 500);
        } else {
          setIsGeocoding(false);
        }
        return;
      }

      setIsGeocoding(true);
      try {
        const latNum = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
        const lngNum = typeof longitude === 'string' ? parseFloat(longitude) : longitude;

        if (isNaN(latNum!) || isNaN(lngNum!) || (latNum === 0 && lngNum === 0)) {
          setIsGeocoding(false);
          return;
        }

        // Check cache first
        const cacheKey = `geocode_${latNum!.toFixed(4)}_${lngNum!.toFixed(4)}`;
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          if (!cancelled) {
            setGeocodedData(JSON.parse(cached));
            setIsGeocoding(false);
          }
          return;
        }

        const result = await reverseGeocodeLocation(latNum!, lngNum!);
        if (!cancelled && result) {
          setGeocodedData(result);
          // Cache in sessionStorage
          sessionStorage.setItem(cacheKey, JSON.stringify(result));
        }
      } catch (error) {
        console.error('useReverseGeocode error:', error);
      } finally {
        if (!cancelled) {
          setIsGeocoding(false);
        }
      }
    };

    // Small initial delay
    const timeout = setTimeout(() => doGeocode(0), 300);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [needsGeocoding, latitude, longitude]);

  // Merge: existing data takes priority, geocoded data fills gaps
  return {
    city: existingCity || geocodedData.city,
    country: existingCountry || geocodedData.country,
    postalCode: existingPostalCode || geocodedData.postalCode,
    isGeocoding,
  };
}
