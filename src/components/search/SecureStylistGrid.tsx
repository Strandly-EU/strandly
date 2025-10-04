import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { secureDirectusApi, validateData, sanitizeData, handleApiError } from "@/lib/secure-directus-api";
import { useSecureAuth } from "@/contexts/SecureAuthContext";
import { LoadingGrid, ErrorState } from "@/components/ui/loading-spinner";
import { getDirectusAssetUrl } from "@/lib/directus-blog";
import { Service } from "@/components/booking/BookingModal";
import { useNavigate } from "react-router-dom";
import { useLocation } from "@/hooks/use-location";
import { type StylistWithDistance, calculateDistances } from "@/lib/geolocation";
import { useQuery } from "@tanstack/react-query";

interface SecureStylistGridProps {
  columns?: 3 | 4;
  query?: string;
  location?: string;
  selectedServices?: string[];
  priceRange?: [number, number];
  sortBy?: string;
  onSortChange?: (sortBy: string) => void;
}

export const SecureStylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [],
  priceRange = [20, 300],
  sortBy = "relevance",
  onSortChange
}: SecureStylistGridProps) => {
  const navigate = useNavigate();
  const { userLocation } = useLocation();
  const { user, hasPermission } = useSecureAuth();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Check if user has permission to view stylists
  const canViewStylists = hasPermission('stylists:read');
  
  const handleBookNow = (stylist: Stylist) => {
    if (!hasPermission('appointments:create')) {
      setError('You do not have permission to book appointments');
      return;
    }
    
    console.log("Booking stylist:", stylist.name);
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    console.log("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic with proper permissions
  };

  // Secure API call with authentication
  const { data: remoteStylists = [], isLoading, isError, error: queryError } = useQuery({
    queryKey: ['secure-stylists', { query, location, selectedServices, priceRange }],
    queryFn: async () => {
      if (!canViewStylists) {
        throw new Error('Insufficient permissions to view stylists');
      }
      
      try {
        // Validate and sanitize filters
        const filters = sanitizeData({
          location,
          services: selectedServices,
          rating: priceRange[0] > 0 ? Math.floor(priceRange[0] / 50) : undefined,
          price_range: priceRange[0] !== priceRange[1] ? `${priceRange[0]}-${priceRange[1]}` : undefined,
        });
        
        return await secureDirectusApi.fetchStylists(filters);
      } catch (error) {
        console.error('Failed to fetch stylists:', error);
        throw error;
      }
    },
    enabled: canViewStylists,
    retry: (failureCount, error) => {
      // Don't retry on permission errors
      if (error.message?.includes('permission') || error.message?.includes('Authentication')) {
        return false;
      }
      return failureCount < 3;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

  // Calculate distances when stylists and location are available
  useEffect(() => {
    if (remoteStylists.length > 0 && userLocation) {
      const stylistsWithCoords = remoteStylists.filter(stylist => 
        stylist.location_latitude && stylist.location_longitude
      );
      
      if (stylistsWithCoords.length > 0) {
        const distances = calculateDistances(userLocation, stylistsWithCoords);
        setStylistsWithDistance(distances);
      }
    }
  }, [remoteStylists, userLocation]);

  // Map skills to services with proper validation
  const mapSkillsToServices = (skills: any[]): Service[] => {
    if (!Array.isArray(skills)) return [];
    
    return skills.map((skill: any) => {
      // Validate skill data
      const validation = validateData(skill, {
        services_id: { type: 'object', required: true },
      });
      
      if (!validation.isValid) {
        console.warn('Invalid skill data:', skill, validation.errors);
        return null;
      }
      
      const service = skill.services_id;
      if (!service || !service.name) return null;
      
      // Sanitize service data
      const sanitizedService = sanitizeData({
        id: skill.id?.toString() || '',
        name: service.name,
        description: service.description || '',
        price: service.price || '0',
        duration: 60, // Default duration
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

  // Map remote stylists to Stylist interface with proper validation
  const mapped: Stylist[] = remoteStylists.map((s: any) => {
    // Validate stylist data
    const validation = validateData(s, {
      id: { type: 'string', required: true },
      profile: { type: 'object', required: false },
    });
    
    if (!validation.isValid) {
      console.warn('Invalid stylist data:', s, validation.errors);
      return null;
    }
    
    // Sanitize stylist data
    const sanitizedStylist = sanitizeData(s);
    
    // Debug the raw data structure
    console.log(`Raw stylist data for ${sanitizedStylist.id}:`, {
      has_profile: !!sanitizedStylist.profile,
      profile_data: sanitizedStylist.profile,
      profile_name: sanitizedStylist.profile ? `${sanitizedStylist.profile.first_name} ${sanitizedStylist.profile.last_name}` : 'No profile',
      profile_avatar: sanitizedStylist.profile?.avatar,
      direct_first_name: sanitizedStylist.first_name,
      direct_last_name: sanitizedStylist.last_name,
      cover_image: sanitizedStylist.cover_image,
      portfolio: sanitizedStylist.portfolio
    });

    // Use profile relationship for names, with fallback to direct fields
    let fullName;
    if (sanitizedStylist.profile && sanitizedStylist.profile.first_name && sanitizedStylist.profile.last_name) {
      fullName = `${sanitizedStylist.profile.first_name} ${sanitizedStylist.profile.last_name}`;
    } else if (sanitizedStylist.first_name && sanitizedStylist.last_name) {
      fullName = `${sanitizedStylist.first_name} ${sanitizedStylist.last_name}`;
    } else if (sanitizedStylist.first_name) {
      fullName = sanitizedStylist.first_name;
    } else if (sanitizedStylist.last_name) {
      fullName = sanitizedStylist.last_name;
    } else {
      fullName = `Stylist ${sanitizedStylist.id}`;
    }

    // Use profile picture from profile relationship, then cover_image, then first portfolio image as fallback
    const profilePicture = sanitizedStylist?.profile?.avatar ? getDirectusAssetUrl(sanitizedStylist.profile.avatar) : null;
    const coverImage = sanitizedStylist?.cover_image ? getDirectusAssetUrl(sanitizedStylist.cover_image) : null;
    const firstPortfolioImage = sanitizedStylist?.portfolio && sanitizedStylist.portfolio.length > 0
      ? getDirectusAssetUrl(sanitizedStylist.portfolio[0].directus_files_id)
      : null;
    
    const services = mapSkillsToServices(sanitizedStylist.skills || []);

    // Find distance information for this stylist
    const stylistWithDistance = stylistsWithDistance.find(sd => sd.id === sanitizedStylist.id);

    // Calculate price range from services
    const servicePrices = services.map(svc => svc.price).filter(price => price > 0);
    const minPrice = servicePrices.length > 0 ? Math.min(...servicePrices) : 0;
    const maxPrice = servicePrices.length > 0 ? Math.max(...servicePrices) : 0;
    const priceRange = minPrice > 0 && maxPrice > 0 ?
      (minPrice === maxPrice ? `€${minPrice}` : `€${minPrice}-${maxPrice}`) :
      undefined;

    // Debug logging
    console.log(`Stylist ${sanitizedStylist.id} (${fullName}):`, {
      profile: sanitizedStylist.profile,
      profile_relationship: {
        has_profile: !!sanitizedStylist.profile,
        profile_id: sanitizedStylist.profile?.id,
        profile_name: sanitizedStylist.profile ? `${sanitizedStylist.profile.first_name} ${sanitizedStylist.profile.last_name}` : 'No profile',
        profile_picture: sanitizedStylist.profile?.avatar
      },
      fallback_name: sanitizedStylist.first_name && sanitizedStylist.last_name ? `${sanitizedStylist.first_name} ${sanitizedStylist.last_name}` : 'No fallback',
      mapped_services: services,
      is_featured: sanitizedStylist.is_featured,
      distance: stylistWithDistance?.distanceText,
      priceRange: priceRange,
      availability: sanitizedStylist.availability,
      social_links: {
        whatsapp: sanitizedStylist.social_whatsapp,
        instagram: sanitizedStylist.social_instagram,
        facebook: sanitizedStylist.social_facebook,
        website: sanitizedStylist.social_website
      }
    });

    // Determine the best image to use
    const finalImage = profilePicture || coverImage || firstPortfolioImage;
    console.log(`Image sources for ${sanitizedStylist.id}:`, {
      profilePicture,
      profileAvatar: sanitizedStylist.profile?.avatar,
      coverImage,
      firstPortfolioImage,
      finalImage
    });

    return {
      id: sanitizedStylist.id,
      name: fullName,
      location: [sanitizedStylist.location_address, sanitizedStylist.location_city, sanitizedStylist.location_country].filter(Boolean).join(", ") || undefined,
      rating: typeof sanitizedStylist.ratings === 'number' ? sanitizedStylist.ratings : undefined,
      image: finalImage || undefined,
      isTopRated: Boolean(sanitizedStylist.is_featured) || (typeof sanitizedStylist.ratings === 'number' ? sanitizedStylist.ratings >= 4.5 : false),
      isFavorite: false,
      bio: sanitizedStylist.bio,
      specialties: sanitizedStylist.badges,
      services: services,
      distance: stylistWithDistance?.distance,
      distanceText: stylistWithDistance?.distanceText,
      priceRange: priceRange,
      experience: sanitizedStylist.badges?.find((badge: string) => badge.toLowerCase().includes('year')) ||
                 (sanitizedStylist.badges?.length > 0 ? `${sanitizedStylist.badges.length}+ years experience` : undefined),
      tags: [...(sanitizedStylist.badges || []), ...(sanitizedStylist.skills?.map((skill: any) => skill.services_id?.name).filter(Boolean) || [])],
    };
  }).filter(Boolean) as Stylist[];

  // Filter stylists based on search criteria
  const filteredStylists = mapped.filter(stylist => {
    // Text search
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

    // Service filter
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

    // Price range filter
    if (priceRange[0] > 0 || priceRange[1] < 1000) {
      const stylistPrices = stylist.services?.map(service => service.price).filter(price => price > 0) || [];
      if (stylistPrices.length === 0) return false;
      
      const minStylistPrice = Math.min(...stylistPrices);
      const maxStylistPrice = Math.max(...stylistPrices);
      
      if (minStylistPrice > priceRange[1] || maxStylistPrice < priceRange[0]) {
        return false;
      }
    }

    return true;
  });

  // Sort stylists
  const sortedStylists = [...filteredStylists].sort((a, b) => {
    switch (sortBy) {
      case "distance":
        if (!a.distance || !b.distance) return 0;
        return a.distance - b.distance;
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      case "price-low":
        const aMinPrice = Math.min(...(a.services?.map(s => s.price).filter(p => p > 0) || [0]));
        const bMinPrice = Math.min(...(b.services?.map(s => s.price).filter(p => p > 0) || [0]));
        return aMinPrice - bMinPrice;
      case "price-high":
        const aMaxPrice = Math.max(...(a.services?.map(s => s.price).filter(p => p > 0) || [0]));
        const bMaxPrice = Math.max(...(b.services?.map(s => s.price).filter(p => p > 0) || [0]));
        return bMaxPrice - aMaxPrice;
      default:
        return 0;
    }
  });

  // Handle errors
  useEffect(() => {
    if (isError && queryError) {
      const errorMessage = handleApiError(queryError);
      setError(errorMessage);
    } else {
      setError(null);
    }
  }, [isError, queryError]);

  // Show permission error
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

  // Show loading state
  if (isLoading) {
    return <LoadingGrid />;
  }

  // Show error state
  if (isError || error) {
    return <ErrorState message={error || handleApiError(queryError)} />;
  }

  // Show no results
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
