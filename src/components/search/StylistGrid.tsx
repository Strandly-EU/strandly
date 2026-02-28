import { logger } from '@/utils/logger';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { usePwaStylistsWithProfiles } from "@/hooks/use-directus";
import { ErrorState } from "@/components/ui/loading-spinner";
import { EnhancedStylistSkeleton } from "@/components/ui/EnhancedStylistSkeleton";
import { getDirectusAssetUrl } from "@/lib/directus-blog";
import { Service } from "@/components/booking/BookingModal";
import { useNavigate } from "react-router-dom";
import { useLocation } from "@/hooks/use-location";
import { type StylistWithDistance, calculateDistances } from "@/lib/geolocation";

interface StylistGridProps {
  columns?: 3 | 4;
  query?: string;
  location?: string;
  selectedServices?: string[];
  priceRange?: [number, number];
  sortBy?: string;
  onSortChange?: (sortBy: string) => void;
}

// No placeholder data: rely strictly on API responses

export const StylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [],
  priceRange = [20, 300],
  sortBy = "relevance",
  onSortChange
}: StylistGridProps) => {
  const navigate = useNavigate();
  const { userLocation } = useLocation();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  
  const handleBookNow = (stylist: Stylist) => {
    logger.debug("Booking stylist:", stylist.name);
    // Navigate to the stylist profile page
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    logger.debug("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic
  };

  const { data: remoteStylists = [], isLoading, isError, error } = usePwaStylistsWithProfiles();

  // Calculate distances when stylists and location are available
  useEffect(() => {
    if (remoteStylists && userLocation) {
      const stylistLocations = remoteStylists
        .filter(s => s.location_latitude && s.location_longitude)
        .map(s => ({
          id: parseInt(s.id),
          latitude: s.location_latitude || 0,
          longitude: s.location_longitude || 0,
          name: s.first_name && s.last_name 
            ? `${s.first_name} ${s.last_name}`
            : s.first_name || s.last_name || `Stylist ${s.id}`,
          city: s.location_city,
          country: s.location_country,
        }));

      const stylistsWithDistances = calculateDistances(stylistLocations, userLocation);
      setStylistsWithDistance(stylistsWithDistances);
      logger.debug("📍 StylistGrid - Stylists with distances:", stylistsWithDistances);
    }
  }, [remoteStylists, userLocation]);

  // Debug logging
  logger.debug("Remote stylists:", remoteStylists);
  logger.debug("Is loading:", isLoading);
  logger.debug("Is error:", isError);
  logger.debug("Error details:", error);

  // Map Directus data
  // Service group mapping - moved outside function for access by sorting

  // Map skills to actual service objects
  const mapSkillsToServices = (skills: any[] | null): Service[] => {
    if (!skills) return [];
    
    const services = skills.map((skill) => {
      // Handle both direct skill objects and skill IDs
      if (typeof skill === 'object' && skill.services_id) {
        return {
          id: `skill-${skill.id}`,
          name: skill.services_id.name || `Service ${skill.id}`,
          price: skill.services_id.price || 'Contact for pricing',
          duration: 60,
          description: skill.services_id.description || 'Professional styling service'
        };
      } else if (typeof skill === 'number') {
        return {
          id: `skill-${skill}`,
          name: `Service ${skill}`,
          price: 'Contact for pricing',
          duration: 60,
          description: 'Professional styling service'
        };
      } else {
        return {
          id: `skill-${skill}`,
          name: `Service ${skill}`,
          price: 'Contact for pricing',
          duration: 60,
          description: 'Professional styling service'
        };
      }
    });
    
    return services;
  };

  const mapped: Stylist[] = remoteStylists.map((s: any) => {
    // Debug the raw data structure first
    logger.debug(`Raw stylist data for ${s.id}:`, {
      has_profile: !!s.profile,
      profile_data: s.profile,
      profile_name: s.profile ? `${s.profile.first_name} ${s.profile.last_name}` : 'No profile',
      profile_avatar: s.profile?.avatar,
      direct_first_name: s.first_name,
      direct_last_name: s.last_name,
      cover_image: s.cover_image,
      portfolio: s.portfolio
    });
    
    // Use profile relationship for names, with fallback to direct fields
    let fullName;
    if (s.profile && s.profile.first_name && s.profile.last_name) {
      fullName = `${s.profile.first_name} ${s.profile.last_name}`;
    } else if (s.first_name && s.last_name) {
      fullName = `${s.first_name} ${s.last_name}`;
    } else if (s.first_name) {
      fullName = s.first_name;
    } else if (s.last_name) {
      fullName = s.last_name;
    } else {
      fullName = `Stylist ${s.id}`;
    }
    
    // Remove "studio" from the name if it exists
    if (fullName && fullName.toLowerCase().includes('studio')) {
      fullName = fullName.replace(/\s*studio\s*/gi, '').trim();
    }
    
    // Use profile picture from profile relationship, then cover_image, then first portfolio image as fallback
    // Handle cover_image - it can be a string ID, an object with id, or an object with directus_files_id
    let coverImageId: string | null = null;
    if (s?.cover_image) {
      if (typeof s.cover_image === 'string') {
        coverImageId = s.cover_image;
      } else if (s.cover_image?.id) {
        coverImageId = s.cover_image.id;
      } else if (s.cover_image?.directus_files_id) {
        coverImageId = typeof s.cover_image.directus_files_id === 'string' 
          ? s.cover_image.directus_files_id 
          : s.cover_image.directus_files_id?.id;
      }
    }
    
    // Handle portfolio images - extract file ID properly
    let firstPortfolioImageId: string | null = null;
    if (s?.portfolio && s.portfolio.length > 0) {
      const firstPortfolio = s.portfolio[0];
      if (firstPortfolio.directus_files_id) {
        firstPortfolioImageId = typeof firstPortfolio.directus_files_id === 'string'
          ? firstPortfolio.directus_files_id
          : firstPortfolio.directus_files_id?.id;
      }
    }
    
    const profilePicture = s?.profile?.avatar ? getDirectusAssetUrl(s.profile.avatar) : null;
    const coverImage = coverImageId ? getDirectusAssetUrl(coverImageId, { width: 400, quality: 80 }, { autoFormat: true, responsive: true }) : null;
    const firstPortfolioImage = firstPortfolioImageId 
      ? getDirectusAssetUrl(firstPortfolioImageId, { width: 400, quality: 80 }, { autoFormat: true, responsive: true })
      : null;
    const services = mapSkillsToServices(s.skills);
    
    // Find distance information for this stylist
    const stylistWithDistance = stylistsWithDistance.find(sd => sd.id === s.id);
    
    // Calculate price range from services
    const servicePrices = services.map(svc => {
      const priceStr = typeof svc.price === 'string' ? svc.price.replace(/[^\d]/g, '') : '0';
      return parseInt(priceStr) || 0;
    }).filter(price => price > 0);
    
    const minPrice = servicePrices.length > 0 ? Math.min(...servicePrices) : 0;
    const maxPrice = servicePrices.length > 0 ? Math.max(...servicePrices) : 0;
    const priceRange = minPrice > 0 && maxPrice > 0 ? 
      (minPrice === maxPrice ? `€${minPrice}` : `€${minPrice}-${maxPrice}`) : 
      undefined;
    
    // Debug logging
    logger.debug(`Stylist ${s.id} (${fullName}):`, {
      profile: s.profile,
      profile_relationship: {
        has_profile: !!s.profile,
        profile_id: s.profile?.id,
        profile_name: s.profile ? `${s.profile.first_name} ${s.profile.last_name}` : 'No profile',
        profile_picture: s.profile?.profile_picture
      },
      fallback_name: s.first_name && s.last_name ? `${s.first_name} ${s.last_name}` : 'No fallback',
      mapped_services: services,
      is_featured: s.is_featured,
      distance: stylistWithDistance?.distanceText,
      priceRange: priceRange,
      availability: s.availability,
      social_links: {
        whatsapp: s.social_whatsapp,
        instagram: s.social_instagram,
        facebook: s.social_facebook,
        website: s.social_website
      }
    });
    
    // Determine the best image to use
    const finalImage = profilePicture || coverImage || firstPortfolioImage;
    logger.debug(`Image sources for ${s.id}:`, {
      profilePicture,
      profileAvatar: s.profile?.avatar,
      coverImage,
      firstPortfolioImage,
      finalImage
    });
    
    return {
      id: s.id,
      name: fullName,
      business_name: s.business_name,
      headline: s.headline,
      location: [s.location_address, s.location_city, s.location_country].filter(Boolean).join(", ") || undefined,
      rating: typeof s.ratings === 'number' ? s.ratings : undefined,
      total_reviews: s.total_reviews || 0,
      image: finalImage || undefined,
      isTopRated: Boolean(s.is_featured) || (typeof s.ratings === 'number' ? s.ratings >= 4.5 : false),
      isBusiness: Boolean(s.business_name),
      isOnline: Boolean(s.is_online),
      is_verified: Boolean(s.is_verified),
      isFavorite: false,
      bio: s.bio,
      specialties: s.badges,
      years_experience: s.years_experience,
      total_bookings: s.total_bookings || 0,
      // Keep services as Service objects for proper type compatibility
      services: services,
      // Map coordinates and location details correctly
      location_city: s.location_city,
      location_country: s.location_country,
      location_postal_code: s.location_postal_code,
      location_latitude: s.location_latitude,
      location_longitude: s.location_longitude,
      // Add distance information
      distance: stylistWithDistance?.distance,
      distanceText: stylistWithDistance?.distanceText,
      // Add price range
      priceRange: priceRange,
      // Add experience from badges or calculate from years
      experience: s.badges?.find((badge: string) => badge.toLowerCase().includes('year')) || 
                 (s.badges?.length > 0 ? `${s.badges.length}+ years experience` : undefined),
      // Add tags from services and specialties
      tags: [...(s.badges || []), ...(s.skills?.map((skill: any) => skill.services_id?.name).filter(Boolean) || [])],
    };
  });

  const q = (query || "").trim().toLowerCase();
  const lq = (location || "").trim().toLowerCase();
  const data = mapped.filter((s) => {
    // Text search
    const inQuery = q
      ? [s.name, s.bio, ...(s.specialties || []), ...(s.services || [])]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      : true;
    
    // Location filter
    const inLocation = lq ? (s.location || "").toLowerCase().includes(lq) : true;
    
    // Service filter - match against actual service names
    const hasSelectedServices = selectedServices.length === 0 || 
      selectedServices.some(selectedService => {
        // Check if any of the stylist's services match the selected service
        const match = s.services?.some(stylistService => {
          const serviceLower = selectedService.toLowerCase();
          const stylistServiceLower = stylistService.name?.toLowerCase() || '';
          
          // Direct match (exact or partial)
          if (stylistServiceLower.includes(serviceLower) || serviceLower.includes(stylistServiceLower)) {
            return true;
          }
          
          // Key term matching for better UX
          const keyTerms = {
            'afro hair wash & style': ['afro', 'wash', 'style'],
            'braiding (small)': ['braiding', 'small', 'braid'],
            'braiding (medium)': ['braiding', 'medium', 'braid'],
            'braiding (large)': ['braiding', 'large', 'braid'],
            'twists & coils': ['twist', 'coil'],
            'extensions installation': ['extension', 'installation'],
            'hair treatment & deep conditioning': ['treatment', 'conditioning', 'deep'],
            'haircut & shape': ['haircut', 'shape', 'cut'],
            'olaplex treatment': ['olaplex', 'treatment'],
            'relaxer treatment': ['relaxer', 'treatment'],
            'silk press': ['silk press', 'press'],
            'silk press & trim': ['silk press', 'trim', 'press'],
            'full head highlights': ['highlights', 'highlight'],
            'braids & extensions consultation': ['consultation', 'braid', 'extension']
          };
          
          const terms = keyTerms[serviceLower as keyof typeof keyTerms] || [];
          const keyMatch = terms.some(term => stylistServiceLower.includes(term));
          return keyMatch;
        });
        
        return match;
      });
    
    // Price range filter - check if any service falls within the price range
    const inPriceRange = priceRange[0] === 20 && priceRange[1] === 300 ? true : 
      // Check if any of the stylist's services fall within the price range
      s.services?.some(service => {
        const serviceName = typeof service === 'string' ? service : service.name || '';
        // Extract price from service name if it contains price info
        const priceMatch = serviceName.match(/€?(\d+)/);
        if (priceMatch) {
          const servicePrice = parseInt(priceMatch[1]);
          return servicePrice >= priceRange[0] && servicePrice <= priceRange[1];
        }
        
        // Map service names to actual prices from backend
        const servicePrices: Record<string, number> = {
          'afro hair wash & style': 45,
          'braiding (small)': 80,
          'braiding (medium)': 120,
          'braiding (large)': 180,
          'twists & coils': 65,
          'extensions installation': 200,
          'hair treatment & deep conditioning': 55,
          'haircut & shape': 35,
          'olaplex treatment': 50,
          'relaxer treatment': 120,
          'silk press': 75,
          'silk press & trim': 90,
          'full head highlights': 150,
          'braids & extensions consultation': 25
        };
        
        const serviceLower = serviceName.toLowerCase();
        const matchedPrice = Object.entries(servicePrices).find(([key]) => 
          serviceLower.includes(key.toLowerCase())
        );
        
        if (matchedPrice) {
          return matchedPrice[1] >= priceRange[0] && matchedPrice[1] <= priceRange[1];
        }
        
        // If no price found, include the service (assume it's within range)
        return true;
      }) || false;
    
    return inQuery && inLocation && hasSelectedServices && inPriceRange;
  });

  // Debug info (can be removed in production)
  if (selectedServices.length > 0 || (priceRange[0] !== 20 || priceRange[1] !== 300)) {
    logger.debug("🔍 Applied filters:", {
      selectedServices,
      priceRange,
      query: q,
      location: lq,
      resultsCount: data.length
    });
  }

  // Apply sorting
  const sortedData = [...data].sort((a, b) => {
    switch (sortBy) {
      case "distance":
        // Sort by distance (closest first)
        const distanceA = a.distance || Infinity;
        const distanceB = b.distance || Infinity;
        return distanceA - distanceB;
      
      case "rating":
        // Sort by rating (highest first)
        const ratingA = a.rating || 0;
        const ratingB = b.rating || 0;
        return ratingB - ratingA;
      
      case "price-low":
        // Sort by lowest price service (ascending) - simplified for now
        return 0; // TODO: Implement proper price sorting
      
      case "price-high":
        // Sort by highest price service (descending) - simplified for now
        return 0; // TODO: Implement proper price sorting
      
      case "relevance":
      default:
        // Default relevance sorting (featured first, then by rating)
        if (a.isTopRated && !b.isTopRated) return -1;
        if (!a.isTopRated && b.isTopRated) return 1;
        return (b.rating || 0) - (a.rating || 0);
    }
  });

  logger.debug(`🔄 Sorted by: ${sortBy}`);
  logger.debug("📊 Sorted data length:", sortedData.length);
  
  

  if (isError) {
    return (
      <ErrorState
        title="Error Loading Stylists"
        message={error?.message || "We couldn't load the stylists. This might be a temporary issue."}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {isLoading && (
            <div className="h-4 w-4 border-2 border-cocoa-brown border-t-transparent rounded-full animate-spin" />
          )}
          <p className="font-body text-muted-foreground">
            {isLoading ? 'Loading stylists…' : sortedData.length > 0 ? `Showing ${sortedData.length} stylists` : 'No stylists available'}
          </p>
        </div>
        <select 
          className="font-body text-sm border border-input bg-background rounded-md px-3 py-1"
          value={sortBy}
          onChange={(e) => onSortChange?.(e.target.value)}
        >
          <option value="relevance">Sort by: Relevance</option>
          <option value="rating">Sort by: Rating</option>
          <option value="distance">Sort by: Distance</option>
          <option value="price-low">Sort by: Price: Low to High</option>
          <option value="price-high">Sort by: Price: High to Low</option>
        </select>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="mt-6 animate-fade-in">
          <EnhancedStylistSkeleton 
            count={8} 
            columns={columns}
            showHeader={false}
          />
        </div>
      )}

      {/* Stylists Grid */}
      {!isLoading && (
        <div className={
          columns === 3
            ? "grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            : "grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        }>
          {sortedData.length === 0 ? (
            <div className="col-span-full text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 bg-cocoa-brown/10 rounded-full flex items-center justify-center">
                <svg className="w-12 h-12 text-cocoa-brown" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-display text-foreground mb-3">No Stylists Found</h3>
              <p className="font-body text-muted-foreground mb-8 max-w-md mx-auto leading-relaxed">
                {query || location || selectedServices.length > 0
                  ? "We couldn't find any stylists matching your criteria. Try adjusting your filters or search terms." 
                  : "No stylists are currently available in your area. Check back later or try expanding your search."
                }
              </p>
              {(query || location || selectedServices.length > 0) && (
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button 
                  variant="outline" 
                  onClick={() => window.location.reload()}
                  className="font-body"
                >
                    Clear All Filters
                  </Button>
                  <Button 
                    variant="default" 
                    onClick={() => window.location.href = '/search'}
                    className="font-body"
                  >
                    Browse All Stylists
                </Button>
                </div>
              )}
            </div>
          ) : (
            sortedData
              .map((stylist) => (
                <StylistCard
                  key={stylist.id}
                  stylist={stylist}
                  onBookNow={handleBookNow}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))
          )}
        </div>
      )}

      {/* Load More (disabled until backend pagination is wired) */}
      {!isLoading && data.length > 0 ? null : null}
    </div>
  );
};