export interface StylistWithDistance {
  id: number;
  latitude: number;
  longitude: number;
  name: string;
  city?: string;
  country?: string;
  distance: number;
  distanceText: string;
}

export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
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

export const calculateDistances = (stylistLocations: Array<{
  id: number;
  latitude: number;
  longitude: number;
  name: string;
  city?: string;
  country?: string;
}>, userLocation: { latitude: number; longitude: number }): StylistWithDistance[] => {
  return stylistLocations.map(stylist => {
    const distance = calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      stylist.latitude,
      stylist.longitude
    );
    
    return {
      id: stylist.id,
      latitude: stylist.latitude,
      longitude: stylist.longitude,
      name: stylist.name || 'Unknown Stylist',
      city: stylist.city,
      country: stylist.country,
      distance,
      distanceText: distance < 1 
        ? `${Math.round(distance * 1000)}m` 
        : `${distance.toFixed(1)}km`
    };
  });
};