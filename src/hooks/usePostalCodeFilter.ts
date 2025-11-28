import { useState, useEffect, useMemo } from 'react';
import { logger } from '@/utils/logger';
import { geocodePostalCode, validatePostalCode } from '@/lib/geocoding';

export interface PostalCodeFilterOptions {
  postalCode: string;
  country?: string;
  radius?: number; // in km
}

export interface StylistWithPostalCode {
  id: number | string;
  location_postal_code?: string;
  service_postal_codes?: string[];
  service_radius_km?: number;
  location_latitude?: number;
  location_longitude?: number;
  location_city?: string;
  location_country?: string;
  [key: string]: any;
}

export function usePostalCodeFilter(stylists: StylistWithPostalCode[] = []) {
  const [filter, setFilter] = useState<PostalCodeFilterOptions>({
    postalCode: '',
    radius: 50 // default 50km radius
  });
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [filterCenter, setFilterCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  // Load search history from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('postal_code_search_history');
        if (stored) {
          setSearchHistory(JSON.parse(stored));
        }
      } catch (error) {
        logger.error('Failed to load search history:', error);
      }
    }
  }, []);

  // Save search history to localStorage
  const addToSearchHistory = (postalCode: string) => {
    if (!postalCode || postalCode.trim() === '') return;
    
    const normalized = postalCode.toUpperCase().trim();
    const newHistory = [normalized, ...searchHistory.filter(h => h !== normalized)].slice(0, 10);
    setSearchHistory(newHistory);
    
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('postal_code_search_history', JSON.stringify(newHistory));
      } catch (error) {
        logger.error('Failed to save search history:', error);
      }
    }
  };

  // Geocode the filter postal code when it changes
  useEffect(() => {
    const geocodeFilter = async () => {
      if (!filter.postalCode || filter.postalCode.trim() === '') {
        setFilterCenter(null);
        return;
      }

      // Validate postal code format
      if (!validatePostalCode(filter.postalCode, filter.country)) {
        logger.warn('Invalid postal code format:', filter.postalCode);
        setFilterCenter(null);
        return;
      }

      setIsGeocoding(true);
      try {
        const result = await geocodePostalCode(filter.postalCode, filter.country);
        if (result) {
          setFilterCenter({ lat: result.lat, lng: result.lng });
          addToSearchHistory(filter.postalCode);
          logger.debug('Geocoded filter postal code:', result);
        } else {
          setFilterCenter(null);
        }
      } catch (error) {
        logger.error('Failed to geocode filter postal code:', error);
        setFilterCenter(null);
      } finally {
        setIsGeocoding(false);
      }
    };

    geocodeFilter();
  }, [filter.postalCode, filter.country]);

  // Calculate distance between two points using Haversine formula
  const calculateDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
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

  // Check if a stylist matches the postal code filter
  const stylistMatchesFilter = (stylist: StylistWithPostalCode): boolean => {
    if (!filter.postalCode || filter.postalCode.trim() === '') {
      return true; // No filter applied
    }

    // Direct postal code match
    if (stylist.location_postal_code?.toUpperCase().includes(filter.postalCode.toUpperCase())) {
      return true;
    }

    // Check service postal codes
    if (stylist.service_postal_codes?.some(pc => 
      pc.toUpperCase().includes(filter.postalCode.toUpperCase())
    )) {
      return true;
    }

    // Distance-based filtering (if we have coordinates)
    if (filterCenter && stylist.location_latitude && stylist.location_longitude) {
      const distance = calculateDistance(
        filterCenter.lat,
        filterCenter.lng,
        stylist.location_latitude,
        stylist.location_longitude
      );

      // Use stylist's service radius or filter radius
      const maxDistance = stylist.service_radius_km || filter.radius || 50;
      return distance <= maxDistance;
    }

    return false;
  };

  // Get filtered stylists
  const filteredStylists = useMemo(() => {
    if (!filter.postalCode || filter.postalCode.trim() === '') {
      return stylists;
    }

    return stylists.filter(stylistMatchesFilter);
  }, [stylists, filter, filterCenter]);

  // Get unique postal codes from all stylists (for autocomplete)
  const availablePostalCodes = useMemo(() => {
    const codes = new Set<string>();
    
    stylists.forEach(stylist => {
      if (stylist.location_postal_code) {
        codes.add(stylist.location_postal_code);
      }
      if (stylist.service_postal_codes) {
        stylist.service_postal_codes.forEach(code => codes.add(code));
      }
    });

    return Array.from(codes).sort();
  }, [stylists]);

  // Apply filter
  const applyFilter = (newFilter: Partial<PostalCodeFilterOptions>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  };

  // Clear filter
  const clearFilter = () => {
    setFilter({ postalCode: '', radius: 50 });
    setFilterCenter(null);
  };

  // Clear search history
  const clearSearchHistory = () => {
    setSearchHistory([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('postal_code_search_history');
    }
  };

  return {
    filter,
    filteredStylists,
    applyFilter,
    clearFilter,
    isGeocoding,
    filterCenter,
    availablePostalCodes,
    searchHistory,
    clearSearchHistory,
    hasActiveFilter: !!filter.postalCode && filter.postalCode.trim() !== ''
  };
}
