// Geolocation utilities for distance calculation and location services

export interface Location {
  latitude: number;
  longitude: number;
}

export interface StylistLocation {
  id: number;
  latitude: number;
  longitude: number;
  name?: string;
  city?: string;
  country?: string;
}

export interface StylistWithDistance extends StylistLocation {
  distance: number; // in kilometers
  distanceText: string; // formatted distance string
}

/**
 * Calculate the distance between two points using the Haversine formula
 * @param lat1 Latitude of first point
 * @param lon1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lon2 Longitude of second point
 * @returns Distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Format distance for display
 * @param distance Distance in kilometers
 * @returns Formatted distance string
 */
export function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  } else if (distance < 10) {
    return `${distance.toFixed(1)}km`;
  } else {
    return `${Math.round(distance)}km`;
  }
}

/**
 * Get user's current location using browser geolocation API
 * @returns Promise with user's location
 */
export function getUserLocation(): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        reject(new Error(`Geolocation error: ${error.message}`));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes
      }
    );
  });
}

/**
 * Calculate distances for all stylists from user's location
 * @param userLocation User's current location
 * @param stylists Array of stylists with location data
 * @returns Array of stylists with distance information
 */
export function calculateStylistDistances(
  userLocation: Location,
  stylists: StylistLocation[]
): StylistWithDistance[] {
  return stylists
    .filter(stylist => stylist.latitude && stylist.longitude)
    .map(stylist => {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        stylist.latitude,
        stylist.longitude
      );
      
      return {
        ...stylist,
        distance,
        distanceText: formatDistance(distance),
      };
    })
    .sort((a, b) => a.distance - b.distance); // Sort by distance (closest first)
}

/**
 * Get fallback location (London) if geolocation fails
 */
export function getFallbackLocation(): Location {
  return {
    latitude: 51.5074,
    longitude: -0.1278,
  };
}

/**
 * Check if location is valid
 */
export function isValidLocation(location: Location): boolean {
  return (
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
}
