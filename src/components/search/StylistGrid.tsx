import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { usePwaStylistsWithProfiles } from "@/hooks/use-directus";
import { LoadingSpinner, LoadingGrid, ErrorState } from "@/components/ui/loading-spinner";
import { toAssetUrl, Service } from "@/lib/directus";
import { useNavigate } from "react-router-dom";
import { useLocation } from "@/hooks/use-location";
import { type StylistWithDistance } from "@/lib/geolocation";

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
  const { userLocation, calculateDistances } = useLocation();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  
  const handleBookNow = (stylist: Stylist) => {
    console.log("Booking stylist:", stylist.name);
    // Navigate to the stylist profile page
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    console.log("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic
  };

  const { data: remoteStylists = [], isLoading, isError, error } = usePwaStylistsWithProfiles();

  // Calculate distances when stylists and location are available
  useEffect(() => {
    if (remoteStylists && userLocation) {
      const stylistLocations = remoteStylists
        .filter(s => s.location_latitude && s.location_longitude)
        .map(s => ({
          id: s.id,
          latitude: parseFloat(s.location_latitude),
          longitude: parseFloat(s.location_longitude),
          name: s.profile?.first_name && s.profile?.last_name 
            ? `${s.profile.first_name} ${s.profile.last_name}`
            : s.profile?.first_name || s.profile?.last_name || `Stylist ${s.id}`,
          city: s.location_city,
          country: s.location_country,
        }));

      const stylistsWithDistances = calculateDistances(stylistLocations);
      setStylistsWithDistance(stylistsWithDistances);
      console.log("📍 StylistGrid - Stylists with distances:", stylistsWithDistances);
    }
  }, [remoteStylists, userLocation, calculateDistances]);

  // Debug logging
  console.log("Remote stylists:", remoteStylists);
  console.log("Is loading:", isLoading);
  console.log("Is error:", isError);
  console.log("Error details:", error);

  // Map Directus data
  // Service group mapping - moved outside function for access by sorting
  const serviceGroupMap: Record<string, Service[]> = {
      "Hair Treatments": [
        { id: "1", name: "Olaplex Treatment", price: 50, duration: 60, description: "Professional Olaplex treatment for damaged hair" },
        { id: "2", name: "Hair Treatment & Deep Conditioning", price: 55, duration: 60, description: "Intensive hair treatment for healthy hair" },
        { id: "3", name: "Relaxer Treatment", price: 120, duration: 150, description: "Professional relaxer treatment" },
        { id: "17", name: "Afro Hair Wash & Style", price: 45, duration: 60, description: "Professional wash, conditioning, and styling for Afro hair types" },
        { id: "18", name: "Haircut & Shape", price: 35, duration: 45, description: "Professional haircut and shaping for Afro hair types" }
      ],
      "Natural Hair Styling": [
        { id: "4", name: "Silk Press", price: 75, duration: 90, description: "Professional silk press for smooth, sleek hair" },
        { id: "5", name: "Silk Press & Trim", price: 90, duration: 120, description: "Silk press with professional trim" },
        { id: "6", name: "Full Head Highlights", price: 150, duration: 180, description: "Full head highlighting service" }
      ],
      "Braiding": [
        { id: "7", name: "Braiding (Small)", price: 80, duration: 60, description: "Small braids for Afro hair - includes consultation and styling" },
        { id: "8", name: "Braiding (Medium)", price: 120, duration: 60, description: "Medium-sized braids for Afro hair with premium styling" },
        { id: "9", name: "Braiding (Large)", price: 180, duration: 60, description: "Large braids for Afro hair - premium service with consultation" },
        { id: "10", name: "Twists & Coils", price: 65, duration: 60, description: "Professional twists and coil styling for natural Afro hair" },
        { id: "11", name: "Braids & Extensions Consultation", price: 25, duration: 30, description: "Personalized consultation for braid styles and extension options" }
      ],
      "Wig Installation": [
        { id: "12", name: "Extensions Installation", price: 90, duration: 120, description: "Professional extensions installation" }
      ],
      "Hair Extensions": [
        { id: "12", name: "Extensions Installation", price: 200, duration: 120, description: "Professional extensions installation" }
      ],
      "Hair Coloring": [
        { id: "6", name: "Full Head Highlights", price: 150, duration: 180, description: "Full head highlighting service" }
      ],
      "Protective Styles": [
        { id: "7", name: "Braiding (Small)", price: 80, duration: 60, description: "Small braids for Afro hair - includes consultation and styling" },
        { id: "8", name: "Braiding (Medium)", price: 120, duration: 60, description: "Medium-sized braids for Afro hair with premium styling" },
        { id: "9", name: "Braiding (Large)", price: 180, duration: 60, description: "Large braids for Afro hair - premium service with consultation" },
        { id: "10", name: "Twists & Coils", price: 65, duration: 60, description: "Professional twists and coil styling for natural Afro hair" }
      ],
      "Locs & Dreadlocks": [
        { id: "15", name: "Loc Maintenance", price: 60, duration: 90, description: "Professional loc maintenance and care" },
        { id: "16", name: "Dreadlock Installation", price: 120, duration: 180, description: "Professional dreadlock installation" }
      ],
      "Braids": [
        { id: "7", name: "Braiding (Small)", price: 80, duration: 60, description: "Small braids for Afro hair - includes consultation and styling" },
        { id: "8", name: "Braiding (Medium)", price: 120, duration: 60, description: "Medium-sized braids for Afro hair with premium styling" },
        { id: "9", name: "Braiding (Large)", price: 180, duration: 60, description: "Large braids for Afro hair - premium service with consultation" },
        { id: "10", name: "Twists & Coils", price: 65, duration: 60, description: "Professional twists and coil styling for natural Afro hair" },
        { id: "11", name: "Braids & Extensions Consultation", price: 25, duration: 30, description: "Personalized consultation for braid styles and extension options" }
      ],
      "Wigs": [
        { id: "12", name: "Extensions Installation", price: 200, duration: 120, description: "Professional extensions installation" }
      ]
    };

  // Map service groups to actual service objects
  const mapServiceGroupsToServices = (serviceGroups: string[] | null): Service[] => {
    if (!serviceGroups) return [];
    
    const services = serviceGroups.flatMap(group => serviceGroupMap[group] || []);
    console.log(`Service groups ${serviceGroups} mapped to services:`, services);
    console.log(`Service names:`, services.map(s => s.name));
    return services;
  };

  const mapped: Stylist[] = remoteStylists.map((s: any) => {
    const fullName = s?.profile ? [s.profile.first_name, s.profile.last_name].filter(Boolean).join(" ") : undefined;
    const profileImage = toAssetUrl(s?.profile?.avatar);
    const coverImage = toAssetUrl(s?.cover_image);
    const services = mapServiceGroupsToServices(s.service_group_order);
    
    // Find distance information for this stylist
    const stylistWithDistance = stylistsWithDistance.find(sd => sd.id === s.id);
    
    // Debug logging
    console.log(`Stylist ${s.id} (${fullName}):`, {
      service_group_order: s.service_group_order,
      mapped_services: services,
      is_featured: s.is_featured,
      distance: stylistWithDistance?.distanceText
    });
    
    return {
      id: s.id,
      name: fullName || undefined,
      location: [s.location_address, s.location_city, s.location_country].filter(Boolean).join(", ") || undefined,
      rating: typeof s.ratings === 'number' ? s.ratings : undefined,
      image: profileImage || coverImage,
      isTopRated: Boolean(s.is_featured) || (typeof s.ratings === 'number' ? s.ratings >= 4.5 : false),
      isFavorite: false,
      bio: s.bio,
      specialties: s.badges,
      // Keep services as strings for safe rendering in cards; Booking flows normalize as needed
      services: services.map((svc) => svc.name),
      // Add distance information
      distance: stylistWithDistance?.distance,
      distanceText: stylistWithDistance?.distanceText,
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
          const stylistServiceLower = stylistService.toLowerCase();
          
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
        // Extract price from service name if it contains price info
        const priceMatch = service.match(/€?(\d+)/);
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
        
        const serviceLower = service.toLowerCase();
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
    console.log("🔍 Applied filters:", {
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
        // Sort by lowest price service (ascending)
        const getMinPrice = (stylist: Stylist) => {
          if (!stylist.services || stylist.services.length === 0) return 0;
          const prices = stylist.services.map(serviceName => {
            for (const group of Object.values(serviceGroupMap)) {
              const service = group.find(svc => svc.name === serviceName);
              if (service) return service.price;
            }
            return 0;
          });
          return Math.min(...prices);
        };
        return getMinPrice(a) - getMinPrice(b);
      
      case "price-high":
        // Sort by highest price service (descending)
        const getMaxPrice = (stylist: Stylist) => {
          if (!stylist.services || stylist.services.length === 0) return 0;
          const prices = stylist.services.map(serviceName => {
            for (const group of Object.values(serviceGroupMap)) {
              const service = group.find(svc => svc.name === serviceName);
              if (service) return service.price;
            }
            return 0;
          });
          return Math.max(...prices);
        };
        return getMaxPrice(b) - getMaxPrice(a);
      
      case "relevance":
      default:
        // Default relevance sorting (featured first, then by rating)
        if (a.isTopRated && !b.isTopRated) return -1;
        if (!a.isTopRated && b.isTopRated) return 1;
        return (b.rating || 0) - (a.rating || 0);
    }
  });

  console.log(`🔄 Sorted by: ${sortBy}`);
  console.log("📊 Sorted data length:", sortedData.length);
  
  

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
          <LoadingGrid 
            count={8} 
            columns={columns}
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