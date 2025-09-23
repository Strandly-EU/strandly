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
  selectedSpecialties?: string[];
  priceRange?: [number, number];
}

// No placeholder data: rely strictly on API responses

export const StylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [], 
  selectedSpecialties = [], 
  priceRange = [20, 200] 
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
  // Map service groups to actual service objects
  const mapServiceGroupsToServices = (serviceGroups: string[] | null): Service[] => {
    if (!serviceGroups) return [];
    
    const serviceGroupMap: Record<string, Service[]> = {
      "Treatments": [
        { id: "1", name: "Olaplex Treatment", price: 80, duration: 90, description: "Professional Olaplex treatment for damaged hair" },
        { id: "2", name: "Hair Treatment & Deep Conditioning", price: 45, duration: 60, description: "Intensive hair treatment for healthy hair" },
        { id: "3", name: "Relaxer Treatment", price: 70, duration: 120, description: "Professional relaxer treatment" }
      ],
      "Styling": [
        { id: "4", name: "Silk Press", price: 80, duration: 120, description: "Professional silk press for smooth, sleek hair" },
        { id: "5", name: "Silk Press & Trim", price: 100, duration: 150, description: "Silk press with professional trim" },
        { id: "6", name: "Full Head Highlights", price: 150, duration: 180, description: "Full head highlighting service" }
      ],
      "Braids": [
        { id: "7", name: "Braiding (Small)", price: 80, duration: 60, description: "Small braids for Afro hair - includes consultation and styling" },
        { id: "8", name: "Braiding (Medium)", price: 120, duration: 60, description: "Medium-sized braids for Afro hair with premium styling" },
        { id: "9", name: "Braiding (Large)", price: 180, duration: 60, description: "Large braids for Afro hair - premium service with consultation" },
        { id: "10", name: "Twists & Coils", price: 65, duration: 60, description: "Professional twists and coil styling for natural Afro hair" },
        { id: "11", name: "Braids & Extensions Consultation", price: 25, duration: 30, description: "Personalized consultation for braid styles and extension options" }
      ],
      "Wigs": [
        { id: "12", name: "Extensions Installation", price: 90, duration: 120, description: "Professional extensions installation" }
      ],
      "Cuts": [
        { id: "13", name: "Haircut & Shape", price: 55, duration: 90, description: "Professional haircut and shaping" }
      ],
      "Wash": [
        { id: "14", name: "Afro Hair Wash & Style", price: 40, duration: 60, description: "Specialized wash and style for Afro hair" }
      ]
    };

    const services = serviceGroups.flatMap(group => serviceGroupMap[group] || []);
    console.log(`Service groups ${serviceGroups} mapped to services:`, services);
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
    
    // Service type filter - more flexible matching
    const hasSelectedServices = selectedServices.length === 0 || 
      selectedServices.some(service => 
        s.services?.some(stylistService => {
          const serviceLower = service.toLowerCase();
          const stylistServiceLower = stylistService.toLowerCase();
          // Check for exact match or partial match
          return stylistServiceLower.includes(serviceLower) || 
                 serviceLower.includes(stylistServiceLower) ||
                 // Check for key terms
                 (serviceLower.includes('braiding') && stylistServiceLower.includes('braiding')) ||
                 (serviceLower.includes('natural') && stylistServiceLower.includes('natural')) ||
                 (serviceLower.includes('wig') && stylistServiceLower.includes('wig')) ||
                 (serviceLower.includes('extension') && stylistServiceLower.includes('extension')) ||
                 (serviceLower.includes('protective') && stylistServiceLower.includes('protective')) ||
                 (serviceLower.includes('coloring') && stylistServiceLower.includes('coloring')) ||
                 (serviceLower.includes('treatment') && stylistServiceLower.includes('treatment'));
        })
      );
    
    // Specialty filter - more flexible matching
    const hasSelectedSpecialties = selectedSpecialties.length === 0 || 
      selectedSpecialties.some(specialty => 
        s.specialties?.some(stylistSpecialty => {
          const specialtyLower = specialty.toLowerCase();
          const stylistSpecialtyLower = stylistSpecialty.toLowerCase();
          // Check for exact match or partial match
          return stylistSpecialtyLower.includes(specialtyLower) || 
                 specialtyLower.includes(stylistSpecialtyLower) ||
                 // Check for key terms
                 (specialtyLower.includes('natural') && stylistSpecialtyLower.includes('natural')) ||
                 (specialtyLower.includes('braiding') && stylistSpecialtyLower.includes('braiding')) ||
                 (specialtyLower.includes('protective') && stylistSpecialtyLower.includes('protective'));
        })
      );
    
    // Price range filter - check if any service falls within the price range
    const inPriceRange = priceRange[0] === 20 && priceRange[1] === 200 ? true : 
      // For now, we'll use a simplified approach since we don't have actual price data
      // In a real implementation, you'd check the actual service prices
      true; // Placeholder - all stylists pass price filter for now
    
    return inQuery && inLocation && hasSelectedServices && hasSelectedSpecialties && inPriceRange;
  });

  console.log("Mapped data:", data);
  console.log("Data length:", data.length);
  console.log("Applied filters:", {
    selectedServices,
    selectedSpecialties,
    priceRange,
    query: q,
    location: lq
  });
  
  // Debug each stylist's services
  data.forEach((stylist, index) => {
    console.log(`Stylist ${index + 1} (${stylist.name}):`, {
      services: stylist.services,
      servicesLength: stylist.services?.length || 0,
      isTopRated: stylist.isTopRated
    });
  });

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
            {isLoading ? 'Loading stylists…' : data.length > 0 ? `Showing ${data.length} stylists` : 'No stylists available'}
          </p>
        </div>
        <select 
          className="font-body text-sm border border-input bg-background rounded-md px-3 py-1"
          onChange={(e) => {
            const sortBy = e.target.value;
            if (sortBy === 'distance') {
              // Sort by distance (closest first)
              data.sort((a, b) => (a.distance || 0) - (b.distance || 0));
            } else if (sortBy === 'rating') {
              // Sort by rating (highest first)
              data.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            }
          }}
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
          {data.length === 0 ? (
            <div className="col-span-full text-center py-16">
              <div className="text-6xl mb-4">💇‍♀️</div>
              <h3 className="text-xl font-display text-foreground mb-2">No Stylists Found</h3>
              <p className="font-body text-muted-foreground mb-6 max-w-md mx-auto">
                {query || location 
                  ? "Try adjusting your search criteria or location." 
                  : "No stylists are currently available. Check back later!"
                }
              </p>
              {(query || location) && (
                <Button 
                  variant="outline" 
                  onClick={() => window.location.reload()}
                  className="font-body"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            data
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