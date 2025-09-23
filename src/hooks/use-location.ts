import { useState, useEffect, useCallback } from 'react';
import { 
  getUserLocation, 
  getFallbackLocation, 
  calculateStylistDistances,
  type Location,
  type StylistLocation,
  type StylistWithDistance
} from '@/lib/geolocation';

interface UseLocationReturn {
  userLocation: Location | null;
  isLoading: boolean;
  error: string | null;
  requestLocation: () => Promise<void>;
  calculateDistances: (stylists: StylistLocation[]) => StylistWithDistance[];
}

export function useLocation(): UseLocationReturn {
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const location = await getUserLocation();
      setUserLocation(location);
      console.log('📍 User location obtained:', location);
    } catch (err) {
      console.warn('⚠️ Failed to get user location, using fallback:', err);
      const fallbackLocation = getFallbackLocation();
      setUserLocation(fallbackLocation);
      setError('Unable to get your location. Using default location (London).');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const calculateDistances = useCallback((stylists: StylistLocation[]): StylistWithDistance[] => {
    if (!userLocation) {
      console.warn('No user location available for distance calculation');
      return stylists.map(stylist => ({
        ...stylist,
        distance: 0,
        distanceText: 'Unknown',
      }));
    }

    return calculateStylistDistances(userLocation, stylists);
  }, [userLocation]);

  // Auto-request location on mount
  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return {
    userLocation,
    isLoading,
    error,
    requestLocation,
    calculateDistances,
  };
}
