import { logger } from '@/utils/logger';

import { useState, useEffect } from "react";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { secureDirectusApi, validateData, sanitizeData, handleApiError } from "@/lib/secure-directus-api";
import { useSecureAuth } from "@/contexts/SecureAuthContext";
import { useFavorites } from "@/hooks/useFavorites";
import { ErrorState } from "@/components/ui/loading-spinner";
import { EnhancedStylistSkeleton } from "@/components/ui/EnhancedStylistSkeleton";
import { getDirectusAssetUrl } from "@/lib/directus-blog";
import { Service } from "@/components/booking/BookingModal";
import { useNavigate } from "react-router-dom";
import { useLocation } from "@/hooks/use-location";
import { type StylistWithDistance, calculateDistances } from "@/lib/geolocation";
import { useQuery } from "@tanstack/react-query";
import { type StylistWithProfileData } from "@/lib/simple-directus-api";

interface SecureStylistGridProps {
  columns?: 3 | 4;
  query?: string;
  location?: string;
  selectedServices?: string[];
  priceRange?: [number, number];
  sortBy?: string;
  // onSortChange?: (sortBy: string) => void;
}

export const SecureStylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [],
  priceRange = [20, 300],
  sortBy = "relevance",
  // onSortChange
}: SecureStylistGridProps) => {
  const navigate = useNavigate();
  const { userLocation } = useLocation();
  const { hasPermission } = useSecureAuth();
  const { toggleFavorite, isFavorited } = useFavorites();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const canViewStylists = hasPermission('stylists:read');
  
  const handleBookNow = (stylist: Stylist) => {
    if (!hasPermission('appointments:create')) {
      setError('You do not have permission to book appointments');
      return;
    }
    
    logger.debug("Booking stylist:", stylist.name);
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = async (stylistId: string) => {
    logger.debug("Toggling favorite for stylist:", stylistId);
    await toggleFavorite(stylistId);
  };

  const { data: remoteStylists = [], isLoading, isError, error: queryError } = useQuery<StylistWithProfileData[]>({ 
    queryKey: ['secure-stylists', { query, location, selectedServices, priceRange }],
    queryFn: async () => {
      if (!canViewStylists) {
        throw new Error('Insufficient permissions to view stylists');
      }
      
      try {
        const filters = sanitizeData({
          location,
          services: selectedServices,
          rating: priceRange[0] > 0 ? Math.floor(priceRange[0] / 50) : undefined,
          price_range: priceRange[0] !== priceRange[1] ? `${priceRange[0]}-${priceRange[1]}` : undefined,
        });
        
        return await secureDirectusApi.fetchStylists(filters);
      } catch (error) {
        logger.error('Failed to fetch stylists:', error);
        throw error;
      }
    },
    enabled: canViewStylists,
    retry: (failureCount, error: any) => {
      if (error.message?.includes('permission') || error.message?.includes('Authentication')) {
        return false;
      }
      return failureCount < 3;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (renamed from cacheTime)
  });

  useEffect(() => {
    if (remoteStylists.length > 0 && userLocation) {
      const stylistsWithCoords = remoteStylists.filter((stylist: StylistWithProfileData) => 
        stylist.stylist.location_latitude && stylist.stylist.location_longitude
      );
      
      if (stylistsWithCoords.length > 0) {
        // @ts-ignore
        const distances = calculateDistances(userLocation, stylistsWithCoords.map(s => ({...s.stylist, id: s.stylist.id.toString() })));
        setStylistsWithDistance(distances);
      }
    }
  }, [remoteStylists, userLocation]);

  const mapSkillsToServices = (skills: any[]): Service[] => {
    if (!Array.isArray(skills)) return [];
    
    return skills.map((skill: any) => {
      const validation = validateData(skill, {
        services_id: { type: 'object', required: true },
      });
      
      if (!validation.isValid) {
        logger.warn('Invalid skill data:', skill, validation.errors);
        return null;
      }
      
      const service = skill.services_id;
      if (!service || !service.name) return null;
      
      const sanitizedService = sanitizeData({
        id: skill.id?.toString() || '',
        name: service.name,
        description: service.description || '',
        price: service.price || '0',
        duration: 60,
        service_category: 'Hair Styling',
        tags: [],
        is_popular: false,
        display_order: 0,
      });
      
      return {
        id: sanitizedService.id,
        name: sanitizedService.name,
        description: sanitizedService.description,
        price: parseInt(sanitizedService.price.replace(/[^\d]/g, '')) || 0,
        duration: sanitizedService.duration,
        service_category: sanitizedService.service_category,
        tags: sanitizedService.tags,
        is_popular: sanitizedService.is_popular,
        display_order: sanitizedService.display_order,
      };
    }).filter(Boolean) as Service[];
  };

  const mapped: Stylist[] = remoteStylists.map((s: StylistWithProfileData) => {
    const validation = validateData(s, {
      stylist: { type: 'object', required: true },
      profile: { type: 'object', required: true },
    });
    
    if (!validation.isValid) {
      logger.warn('Invalid stylist data:', s, validation.errors);
      return null;
    }
    
    const sanitizedStylist = sanitizeData(s.stylist);
    const sanitizedProfile = sanitizeData(s.profile);

    let fullName = `${sanitizedProfile.first_name} ${sanitizedProfile.last_name}`.trim() || `Stylist ${sanitizedStylist.id}`;

    const profilePicture = sanitizedProfile?.avatar ? getDirectusAssetUrl(sanitizedProfile.avatar) : null;
    const coverImage = sanitizedStylist?.cover_image ? getDirectusAssetUrl(sanitizedStylist.cover_image) : null;
    const firstPortfolioImage = sanitizedStylist?.portfolio && sanitizedStylist.portfolio.length > 0
      ? getDirectusAssetUrl(sanitizedStylist.portfolio[0].directus_files_id)
      : null;
    
    const services = mapSkillsToServices(sanitizedStylist.skills || []);

    const stylistWithDistance = stylistsWithDistance.find(sd => sd.id.toString() === sanitizedStylist.id.toString());

    const servicePrices = services.map(svc => typeof svc.price === 'string' ? parseFloat(svc.price) : svc.price).filter(price => price > 0);
    const minPrice = servicePrices.length > 0 ? Math.min(...servicePrices) : 0;
    const maxPrice = servicePrices.length > 0 ? Math.max(...servicePrices) : 0;
    const priceRange = minPrice > 0 && maxPrice > 0 ?
      (minPrice === maxPrice ? `€${minPrice}` : `€${minPrice}-${maxPrice}`) :
      undefined;

    const finalImage = profilePicture || coverImage || firstPortfolioImage;

    return {
      id: sanitizedStylist.id.toString(),
      name: fullName,
      location: [sanitizedStylist.business_address, sanitizedStylist.location_city, sanitizedStylist.location_country].filter(Boolean).join(", ") || undefined,
      rating: typeof sanitizedStylist.ratings === 'number' ? sanitizedStylist.ratings : undefined,
      image: finalImage || undefined,
      isTopRated: Boolean(sanitizedStylist.is_featured) || (typeof sanitizedStylist.ratings === 'number' ? Number(sanitizedStylist.ratings) >= 4.5 : false),
      bio: sanitizedStylist.bio,
      specialties: sanitizedStylist.badges,
      services: services,
      isFavorite: isFavorited(sanitizedStylist.id.toString()),
      distance: stylistWithDistance?.distance,
      distanceText: stylistWithDistance?.distanceText,
      priceRange: priceRange,
      experience: sanitizedStylist.badges?.find((badge: string) => badge.toLowerCase().includes('year')) ||
                 (sanitizedStylist.badges?.length > 0 ? `${sanitizedStylist.badges.length}+ years experience` : undefined),
      tags: [...(sanitizedStylist.badges || []), ...(sanitizedStylist.skills?.map((skill: any) => skill.services_id?.name).filter(Boolean) || [])],
    };
  }).filter(Boolean) as Stylist[];

  const filteredStylists = mapped.filter(stylist => {
    if (query) {
      const searchTerm = query.toLowerCase();
      const matchesName = stylist.name?.toLowerCase().includes(searchTerm);
      const matchesLocation = stylist.location?.toLowerCase().includes(searchTerm);
      const matchesBio = stylist.bio?.toLowerCase().includes(searchTerm);
      const matchesServices = stylist.services?.some(service => 
        service.name.toLowerCase().includes(searchTerm)
      );
      
      if (!matchesName && !matchesLocation && !matchesBio && !matchesServices) {
        return false;
      }
    }

    if (selectedServices.length > 0) {
      const stylistServices = stylist.services?.map(service => service.name.toLowerCase()) || [];
      const hasMatchingService = selectedServices.some(selectedService =>
        stylistServices.some(stylistService => 
          stylistService.includes(selectedService.toLowerCase())
        )
      );
      
      if (!hasMatchingService) {
        return false;
      }
    }

    if (priceRange[0] > 0 || priceRange[1] < 1000) {
      const stylistPrices = stylist.services?.map(service => typeof service.price === 'string' ? parseFloat(service.price) : service.price).filter(price => price > 0) || [];
      if (stylistPrices.length === 0) return false;
      
      const minStylistPrice = Math.min(...stylistPrices);
      const maxStylistPrice = Math.max(...stylistPrices);
      
      if (minStylistPrice > priceRange[1] || maxStylistPrice < priceRange[0]) {
        return false;
      }
    }

    return true;
  });

  const sortedStylists = [...filteredStylists].sort((a, b) => {
    switch (sortBy) {
      case "distance":
        if (!a.distance || !b.distance) return 0;
        return a.distance - b.distance;
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      case "price-low":
        const aMinPrice = Math.min(...(a.services?.map(s => typeof s.price === 'string' ? parseFloat(s.price) : s.price).filter(p => p > 0) || [0]));
        const bMinPrice = Math.min(...(b.services?.map(s => typeof s.price === 'string' ? parseFloat(s.price) : s.price).filter(p => p > 0) || [0]));
        return aMinPrice - bMinPrice;
      case "price-high":
        const aMaxPrice = Math.max(...(a.services?.map(s => typeof s.price === 'string' ? parseFloat(s.price) : s.price).filter(p => p > 0) || [0]));
        const bMaxPrice = Math.max(...(b.services?.map(s => typeof s.price === 'string' ? parseFloat(s.price) : s.price).filter(p => p > 0) || [0]));
        return bMaxPrice - aMaxPrice;
      default:
        return 0;
    }
  });

  useEffect(() => {
    if (isError && queryError) {
      const errorMessage = handleApiError(queryError);
      setError(errorMessage);
    } else {
      setError(null);
    }
  }, [isError, queryError]);

  if (!canViewStylists) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">You do not have permission to view stylists.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <EnhancedStylistSkeleton 
        count={8} 
        columns={columns}
        showHeader={true}
      />
    );
  }

  if (isError || error) {
    return <ErrorState message={error || handleApiError(queryError)} />;
  }

  if (sortedStylists.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No stylists found</h3>
          <p className="text-gray-600">Try adjusting your search criteria.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`grid gap-6 ${columns === 3 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}`}>
      {sortedStylists.map((stylist) => (
        <StylistCard
          key={stylist.id}
          stylist={stylist}
          onBookNow={handleBookNow}
          onToggleFavorite={handleToggleFavorite}
        />
      ))}
    </div>
  );
};
