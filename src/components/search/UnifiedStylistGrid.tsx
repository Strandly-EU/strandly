import { logger } from '@/utils/logger';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { ErrorState } from "@/components/ui/loading-spinner";
import { EnhancedStylistSkeleton } from "@/components/ui/EnhancedStylistSkeleton";
import { useNavigate } from "react-router-dom";
import { useLocation } from "@/hooks/use-location";
import { type StylistWithDistance, calculateDistances } from "@/lib/geolocation";
import { simpleDirectusApi, type StylistWithProfileData } from "@/lib/simple-directus-api";

interface UnifiedStylistGridProps {
  columns?: 3 | 4;
  query?: string;
  location?: string;
  selectedServices?: string[];
  priceRange?: [number, number];
  sortBy?: string;
  // onSortChange?: (sortBy: string) => void;
}

export const UnifiedStylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [],
  priceRange = [20, 300],
  sortBy = "relevance",
  // onSortChange
}: UnifiedStylistGridProps) => {
  const navigate = useNavigate();
  const { userLocation } = useLocation();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [stylists, setStylists] = useState<StylistWithProfileData[]>([]);
  
  const handleBookNow = (stylist: Stylist) => {
    logger.debug("Booking stylist:", stylist.name);
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    logger.debug("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic
  };

  // Fetch stylists using unified API
  useEffect(() => {
    const fetchStylists = async () => {
      try {
        setIsLoading(true);
        setIsError(false);
        setError(null);
        
        logger.debug("🔄 Fetching stylists from simple API...");
        logger.debug("   Search query:", query || '(empty)');
        logger.debug("   Location filter:", location || '(none)');
        logger.debug("   Services filter:", selectedServices.length > 0 ? selectedServices : '(none)');
        
        const stylistsData = await simpleDirectusApi.searchStylists({ 
          query: query || undefined,
          location: location || undefined,
          services: selectedServices.length > 0 ? selectedServices : undefined,
          priceRange,
          limit: 50
        });
        
        logger.debug(`✅ Fetched ${stylistsData.length} stylists from simple API`);
        
        if (stylistsData.length === 0) {
          logger.warn('⚠️ No stylists found! Check browser console for status details.');
        }
        
        // Debug logging for services
        stylistsData.forEach((stylistData, index) => {
          const services = stylistData.stylist.services || [];
          logger.debug(`🔍 Stylist ${index + 1}: ${stylistData.stylist.business_name} (ID: ${stylistData.stylist.id})`);
          logger.debug(`   Services: ${services.length}`);
          if (services.length > 0) {
            services.forEach((service: any, serviceIndex: number) => {
              logger.debug(`     ${serviceIndex + 1}. ${service.name} - €${service.price}`);
            });
          }
        });
        
        setStylists(stylistsData);
      } catch (err) {
        logger.error("❌ Failed to fetch stylists:", err);
        setIsError(true);
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStylists();
  }, [query, location, selectedServices, priceRange]);

  // Transform simple data to legacy format for StylistCard compatibility
  const transformStylistData = (stylistWithProfile: StylistWithProfileData): Stylist => {
    const { stylist, profile } = stylistWithProfile;
    
    return {
      id: String(stylist.id),
        name: (stylist.business_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown Stylist') as string,
      // first_name: profile.first_name, // These properties don't exist in Stylist interface
      // last_name: profile.last_name,
      profile: {
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        avatar: profile.avatar 
          ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof profile.avatar === 'string' ? profile.avatar : (profile.avatar as any)?.directus_files_id || (profile.avatar as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
          : undefined
      },
      location: stylist.business_description || '',
      rating: stylist.ratings || 0,
      image: stylist.cover_image 
        ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof stylist.cover_image === 'string' ? stylist.cover_image : (stylist.cover_image as any)?.directus_files_id || (stylist.cover_image as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
        : profile.avatar 
          ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof profile.avatar === 'string' ? profile.avatar : (profile.avatar as any)?.directus_files_id || (profile.avatar as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
          : undefined,
      bio: profile.bio,
      specialties: stylist.badges || [],
      services: stylist.services?.map((s: any) => s.services_id).filter((s: any) => s !== null && s !== undefined) || [],
      social_whatsapp: '',
      social_instagram: stylist.social_instagram,
      social_facebook: stylist.social_links?.facebook || '',
      social_website: stylist.social_website,
      availability: stylist.availability,
      is_featured: stylist.is_featured || false
    };
  };

  // Calculate distances when stylists and location are available
  useEffect(() => {
    if (stylists.length > 0 && userLocation) {
      logger.debug("📍 Calculating distances for stylists...");
      
      const stylistLocations = stylists
        .filter(s => s.stylist.location_latitude && s.stylist.location_longitude)
        .map(s => ({
          id: parseInt(String(s.stylist.id)) || 0,
          latitude: s.stylist.location_latitude || 0,
          longitude: s.stylist.location_longitude || 0,
          name: (s.stylist.business_name || `${s.profile.first_name || ''} ${s.profile.last_name || ''}`.trim() || 'Unknown Stylist') as string,
          city: '',
          country: '',
        }));

      const stylistsWithDistances = calculateDistances(stylistLocations, userLocation);
      setStylistsWithDistance(stylistsWithDistances);
      logger.debug("✅ Distances calculated:", stylistsWithDistances.length, "stylists");
    } else {
      // Transform stylists without distance calculation
      const transformedStylists = stylists.map(stylist => {
        const transformed = transformStylistData(stylist);
        return {
          ...transformed,
          id: parseInt(String(stylist.stylist.id)) || 0,
          latitude: stylist.stylist.location_latitude || 0,
          longitude: stylist.stylist.location_longitude || 0,
          distance: 0,
          distanceText: "Location not available",
          name: transformed.name || 'Unknown Stylist'
        };
      });
      setStylistsWithDistance(transformedStylists);
    }
  }, [stylists, userLocation]);

  // Apply filters and sorting
  const filteredStylists = stylistsWithDistance.filter(stylist => {
    // Find the original stylist data
    const originalStylist = stylists.find(s => s.stylist.id === stylist.id);
    if (!originalStylist) return false;

    // Filter by query
    if (query) {
      const searchTerm = query.toLowerCase();
      const matchesName = stylist.name?.toLowerCase().includes(searchTerm);
      const matchesSpecialties = originalStylist.stylist.badges?.some((badge: string) => 
        badge.toLowerCase().includes(searchTerm)
      );
      if (!matchesName && !matchesSpecialties) return false;
    }

    // Filter by location
    if (location) {
      const locationMatch = stylist.name?.toLowerCase().includes(location.toLowerCase()) ||
                           stylist.city?.toLowerCase().includes(location.toLowerCase()) ||
                           stylist.country?.toLowerCase().includes(location.toLowerCase());
      if (!locationMatch) return false;
    }

    // Filter by services
    if (selectedServices.length > 0) {
      const hasMatchingService = selectedServices.some(service =>
        originalStylist.stylist.badges?.some((badge: string) => 
          badge.toLowerCase().includes(service.toLowerCase())
        )
      );
      if (!hasMatchingService) return false;
    }

    return true;
  });

  // Sort stylists
  const sortedStylists = [...filteredStylists].sort((a, b) => {
    // Find original stylist data for sorting
    const originalA = stylists.find(s => s.stylist.id === a.id);
    const originalB = stylists.find(s => s.stylist.id === b.id);
    
    switch (sortBy) {
      case "rating":
        return (originalB?.stylist.ratings || 0) - (originalA?.stylist.ratings || 0);
      case "distance":
        return (a.distance || 0) - (b.distance || 0);
      case "name":
        return (a.name || "").localeCompare(b.name || "");
      case "relevance":
      default:
        // Featured stylists first, then by rating
        const aFeatured = originalA?.stylist.is_featured || false;
        const bFeatured = originalB?.stylist.is_featured || false;
        if (aFeatured && !bFeatured) return -1;
        if (!aFeatured && bFeatured) return 1;
        return (originalB?.stylist.ratings || 0) - (originalA?.stylist.ratings || 0);
    }
  });

  // Debug logging
  logger.debug("Unified StylistGrid - Stylists:", sortedStylists.length);
  logger.debug("Is loading:", isLoading);
  logger.debug("Is error:", isError);

  if (isLoading) {
    return (
      <EnhancedStylistSkeleton 
        count={8} 
        columns={columns}
        showHeader={true}
      />
    );
  }

  if (isError) {
    return <ErrorState title="Error Loading Stylists" message={error?.message || "Failed to load stylists"} />;
  }

  if (sortedStylists.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-muted-foreground text-lg mb-4">
          No stylists found matching your criteria
        </div>
        <Button 
          variant="outline" 
          onClick={() => window.location.reload()}
          className="bg-background"
        >
          Try Again
        </Button>
      </div>
    );
  }

  const gridCols = columns === 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className={`grid ${gridCols} gap-6 justify-items-center`}>
      {sortedStylists.map((stylist) => {
        // Find original stylist data for StylistCard
        const originalStylist = stylists.find(s => s.stylist.id === stylist.id);
        if (!originalStylist) return null;
        
        const transformedStylist = transformStylistData(originalStylist);
        
        // Debug logging for services
        logger.debug('🔍 UnifiedStylistGrid rendering StylistCard:', {
          stylistId: stylist.id,
          stylistName: transformedStylist.name,
          services: transformedStylist.services,
          servicesLength: transformedStylist.services?.length || 0,
          originalServices: originalStylist.stylist.services
        });
        
        return (
          <StylistCard
            key={stylist.id}
            stylist={transformedStylist}
            onBookNow={handleBookNow}
            onToggleFavorite={handleToggleFavorite}
            showFavoriteButton={true}
            showTopRatedBadge={originalStylist.stylist.is_featured || false}
            className="w-full"
          />
        );
      })}
    </div>
  );
};