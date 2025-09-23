import { useState, useEffect } from 'react';

interface LocationData {
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
}

export const useLocation = () => {
  const [userLocation, setUserLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }

    setIsLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ latitude, longitude });
        setIsLoading(false);
      },
      (error) => {
        setError(error.message);
        setIsLoading(false);
      }
    );
  };

  const calculateDistances = (stylistLocations: Array<{
    id: number;
    latitude: number;
    longitude: number;
    name: string;
    city?: string;
    country?: string;
  }>) => {
    if (!userLocation) return [];

    return stylistLocations.map(stylist => {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        stylist.latitude,
        stylist.longitude
      );
      
      return {
        ...stylist,
        distance,
        distanceText: distance < 1 
          ? `${Math.round(distance * 1000)}m away`
          : `${distance.toFixed(1)}km away`
      };
    });
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  return {
    userLocation,
    isLoading,
    error,
    getCurrentLocation,
    calculateDistances
  };
};