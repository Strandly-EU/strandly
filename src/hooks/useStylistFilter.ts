import { useState, useEffect, useMemo } from 'react';
import { logger } from '@/utils/logger';
import { geocodePostalCode, validatePostalCode } from '@/lib/geocoding';

export interface FilterOptions {
  location: string;
  country?: string;
  radius?: number; // in km
  priceRange: [number, number];
  minRating: number;
  availability: 'any' | 'today' | 'tomorrow' | 'this-week';
  specialties: string[];
}

export interface StylistData {
  id: number | string;
  location_postal_code?: string;
  service_postal_codes?: string[];
  service_radius_km?: number;
  location_latitude?: number;
  location_longitude?: number;
  location_city?: string;
  location_country?: string;
  location_address?: string;
  ratings?: number;
  services?: any[];
  availability?: any;
  specialties?: string[];
  [key: string]: any;
}

const DEFAULT_FILTERS: FilterOptions = {
  location: '',
  radius: 50,
  priceRange: [0, 300],
  minRating: 0,
  availability: 'any',
  specialties: []
};

export function useStylistFilter(stylists: StylistData[] = []) {
  const [filters, setFilters] = useState<FilterOptions>(DEFAULT_FILTERS);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [filterCenter, setFilterCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  // Load search history from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('stylist_search_history');
        if (stored) {
          setSearchHistory(JSON.parse(stored));
        }
      } catch (error) {
        logger.error('Failed to load search history:', error);
      }
    }
  }, []);

  // Save search history
  const addToSearchHistory = (term: string) => {
    if (!term || term.trim() === '') return;
    
    const normalized = term.trim();
    const newHistory = [normalized, ...searchHistory.filter(h => h !== normalized)].slice(0, 10);
    setSearchHistory(newHistory);
    
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('stylist_search_history', JSON.stringify(newHistory));
      } catch (error) {
        logger.error('Failed to save search history:', error);
      }
    }
  };

  // Geocode location when it changes
  useEffect(() => {
    const geocodeLocation = async () => {
      if (!filters.location || filters.location.trim() === '') {
        setFilterCenter(null);
        return;
      }

      // If it looks like a postal code, validate it
      const isPostalCode = /^\d+$/.test(filters.location.replace(/\s/g, '')) || 
                          (filters.location.length <= 8 && /\d/.test(filters.location));

      if (isPostalCode && !validatePostalCode(filters.location, filters.country)) {
        // Don't clear center immediately if it's just partial typing
        if (filters.location.length > 3) {
          logger.warn('Invalid postal code format:', filters.location);
        }
      }

      setIsGeocoding(true);
      try {
        const result = await geocodePostalCode(filters.location, filters.country);
        if (result) {
          setFilterCenter({ lat: result.lat, lng: result.lng });
          addToSearchHistory(filters.location);
          logger.debug('Geocoded filter location:', result);
        } else {
          // Try one more time without country if it failed
          if (filters.country) {
            const retryResult = await geocodePostalCode(filters.location);
            if (retryResult) {
              setFilterCenter({ lat: retryResult.lat, lng: retryResult.lng });
              addToSearchHistory(filters.location);
            } else {
              setFilterCenter(null);
            }
          } else {
            setFilterCenter(null);
          }
        }
      } catch (error) {
        logger.error('Failed to geocode filter location:', error);
        setFilterCenter(null);
      } finally {
        setIsGeocoding(false);
      }
    };

    // Debounce geocoding
    const timeoutId = setTimeout(geocodeLocation, 1000);
    return () => clearTimeout(timeoutId);
  }, [filters.location, filters.country]);

  // Calculate distance
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) *
      Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Check if a stylist matches all filters
  const stylistMatchesFilters = (stylist: StylistData): boolean => {
    // 1. Location Filter
    let locationMatch = true;
    if (filters.location && filters.location.trim() !== '') {
      locationMatch = false;
      
      // Direct text match (city, address, postal code)
      const search = filters.location.toUpperCase();
      if (
        stylist.location_postal_code?.toUpperCase().includes(search) ||
        stylist.location_city?.toUpperCase().includes(search) ||
        stylist.location_address?.toUpperCase().includes(search) ||
        stylist.service_postal_codes?.some(pc => pc.toUpperCase().includes(search))
      ) {
        locationMatch = true;
      }
      
      // Distance match if geocoded
      if (!locationMatch && filterCenter && stylist.location_latitude && stylist.location_longitude) {
        const distance = calculateDistance(
          filterCenter.lat,
          filterCenter.lng,
          stylist.location_latitude,
          stylist.location_longitude
        );
        const maxDistance = stylist.service_radius_km || filters.radius || 50;
        if (distance <= maxDistance) {
          locationMatch = true;
        }
      }
    }

    if (!locationMatch) return false;

    // 2. Price Range Filter
    if (filters.priceRange[0] > 0 || filters.priceRange[1] < 300) {
      const services = stylist.services || [];
      if (services.length === 0) return false; // No services means we can't check price

      const hasServiceInPriceRange = services.some((service: any) => {
        const price = parseFloat(service.price);
        return price >= filters.priceRange[0] && price <= filters.priceRange[1];
      });

      if (!hasServiceInPriceRange) return false;
    }

    // 3. Rating Filter
    if (filters.minRating > 0) {
      const rating = stylist.ratings || 0;
      if (rating < filters.minRating) return false;
    }

    // 4. Availability Filter
    if (filters.availability !== 'any') {
      // This would require checking actual availability slots
      // For now, we'll assume true if they have availability data
      // TODO: Implement actual availability checking logic
      if (!stylist.availability) return false;
    }

    // 5. Specialties Filter
    if (filters.specialties.length > 0) {
      const stylistSpecialties = stylist.specialties || [];
      const hasMatchingSpecialty = filters.specialties.some(s => 
        stylistSpecialties.includes(s)
      );
      if (!hasMatchingSpecialty) return false;
    }

    return true;
  };

  // Get filtered stylists
  const filteredStylists = useMemo(() => {
    return stylists.filter(stylistMatchesFilters);
  }, [stylists, filters, filterCenter]);

  // Apply filter updates
  const updateFilter = (newFilters: Partial<FilterOptions>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  // Reset all filters
  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setFilterCenter(null);
  };

  // Clear search history
  const clearSearchHistory = () => {
    setSearchHistory([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('stylist_search_history');
    }
  };

  const hasActiveFilters = 
    filters.location !== '' || 
    filters.priceRange[0] > 0 || 
    filters.priceRange[1] < 300 || 
    filters.minRating > 0 || 
    filters.availability !== 'any' ||
    filters.specialties.length > 0;

  return {
    filters,
    filteredStylists,
    updateFilter,
    resetFilters,
    isGeocoding,
    filterCenter,
    searchHistory,
    clearSearchHistory,
    hasActiveFilters
  };
}
