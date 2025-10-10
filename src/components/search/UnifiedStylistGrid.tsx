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
  onSortChange?: (sortBy: string) => void;
}

export const UnifiedStylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [],
  priceRange = [20, 300],
  sortBy = "relevance",
  onSortChange
}: UnifiedStylistGridProps) => {
  const navigate = useNavigate();
  const { userLocation } = useLocation();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [stylists, setStylists] = useState<StylistWithProfileData[]>([]);
  
  const handleBookNow = (stylist: Stylist) => {
    console.log("Booking stylist:", stylist.name);
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    console.log("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic
  };

  // Fetch stylists using unified API
  useEffect(() => {
    const fetchStylists = async () => {
      try {
        setIsLoading(true);
        setIsError(false);
        setError(null);
        
        console.log("🔄 Fetching stylists from simple API...");
        const stylistsData = await simpleDirectusApi.searchStylists(query);
        
        console.log(`✅ Fetched ${stylistsData.length} stylists from simple API`);
        setStylists(stylistsData);
      } catch (err) {
        console.error("❌ Failed to fetch stylists:", err);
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
      id: stylist.id,
      name: stylist.business_name || stylist.stylist_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim(),
      first_name: profile.first_name,
      last_name: profile.last_name,
      profile: {
        id: profile.user_id,
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        email: '', // Not available in profiles
        avatar: profile.profile_picture
      },
      location: stylist.business_address || '',
      rating: stylist.ratings,
      image: stylist.stylist_profile_picture_url || profile.profile_picture,
      bio: profile.bio,
      specialties: stylist.badges || [],
      social_whatsapp: '',
      social_instagram: stylist.social_instagram,
      social_facebook: stylist.social_facebook,
      social_website: stylist.social_website,
      availability: stylist.availability,
      is_featured: stylist.is_top_rated,
      // Map skills for compatibility
      skills: stylist.badges?.map((badge, index) => ({
        id: index,
        stylists_id: stylist.id,
        services_id: {
          name: badge,
          description: '',
          price: '0'
        }
      })) || []
    };
  };

  // Calculate distances when stylists and location are available
  useEffect(() => {
    if (stylists.length > 0 && userLocation) {
      console.log("📍 Calculating distances for stylists...");
      
      const stylistLocations = stylists
        .filter(s => s.user.location_latitude && s.user.location_longitude)
        .map(s => ({
          id: parseInt(s.user.id) || s.id,
          latitude: s.user.location_latitude || 0,
          longitude: s.user.location_longitude || 0,
          name: s.business_name || `${s.user.first_name || ''} ${s.user.last_name || ''}`.trim(),
          city: s.user.location_city,
          country: s.user.location_country,
        }));

      const stylistsWithDistances = calculateDistances(stylistLocations, userLocation);
      setStylistsWithDistance(stylistsWithDistances);
      console.log("✅ Distances calculated:", stylistsWithDistances.length, "stylists");
    } else {
      // Transform stylists without distance calculation
      const transformedStylists = stylists.map(stylist => ({
        ...transformStylistData(stylist),
        distance: 0,
        distanceText: "Location not available"
      }));
      setStylistsWithDistance(transformedStylists);
    }
  }, [stylists, userLocation]);

  // Apply filters and sorting
  const filteredStylists = stylistsWithDistance.filter(stylist => {
    // Filter by query
    if (query) {
      const searchTerm = query.toLowerCase();
      const matchesName = stylist.name?.toLowerCase().includes(searchTerm);
      const matchesSpecialties = stylist.specialties?.some(specialty => 
        specialty.toLowerCase().includes(searchTerm)
      );
      if (!matchesName && !matchesSpecialties) return false;
    }

    // Filter by location
    if (location) {
      const locationMatch = stylist.location?.toLowerCase().includes(location.toLowerCase());
      if (!locationMatch) return false;
    }

    // Filter by services
    if (selectedServices.length > 0) {
      const hasMatchingService = selectedServices.some(service =>
        stylist.specialties?.some(specialty => 
          specialty.toLowerCase().includes(service.toLowerCase())
        )
      );
      if (!hasMatchingService) return false;
    }

    return true;
  });

  // Sort stylists
  const sortedStylists = [...filteredStylists].sort((a, b) => {
    switch (sortBy) {
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      case "distance":
        return (a.distance || 0) - (b.distance || 0);
      case "name":
        return (a.name || "").localeCompare(b.name || "");
      case "relevance":
      default:
        // Featured stylists first, then by rating
        if (a.is_featured && !b.is_featured) return -1;
        if (!a.is_featured && b.is_featured) return 1;
        return (b.rating || 0) - (a.rating || 0);
    }
  });

  // Debug logging
  console.log("Unified StylistGrid - Stylists:", sortedStylists.length);
  console.log("Is loading:", isLoading);
  console.log("Is error:", isError);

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
    return <ErrorState error={error} />;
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
      {sortedStylists.map((stylist) => (
        <StylistCard
          key={stylist.id}
          stylist={stylist}
          onBookNow={handleBookNow}
          onToggleFavorite={handleToggleFavorite}
          showFavoriteButton={true}
          showTopRatedBadge={stylist.is_featured}
          className="w-full"
        />
      ))}
    </div>
  );
};