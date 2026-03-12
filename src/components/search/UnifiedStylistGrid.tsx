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
import { StylistMap } from "@/components/search/StylistMap";
import { Map as MapIcon, LayoutGrid, Search as SearchIcon } from "lucide-react";

interface UnifiedStylistGridProps {
  columns?: 3 | 4;
  query?: string;
  location?: string;
  selectedServices?: string[];
  minRating?: number;
  availability?: 'any' | 'today' | 'tomorrow' | 'this-week';
  sortBy?: string;
  closestStylist?: boolean;
  // onSortChange?: (sortBy: string) => void;
}

export const UnifiedStylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = []
  // onSortChange
}: UnifiedStylistGridProps) => {
  const navigate = useNavigate();
  const { userLocation } = useLocation();
  const [stylistsWithDistance, setStylistsWithDistance] = useState<StylistWithDistance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [stylists, setStylists] = useState<StylistWithProfileData[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');





  // Fetch stylists using unified API
  useEffect(() => {
    const fetchStylists = async () => {
      try {
        setIsLoading(true);
        setIsError(false);
        setError(null);
        
        logger.info("🔄 Starting stylist search...");
        logger.debug("   Search query:", query || '(empty)');
        logger.debug("   Location filter:", location || '(none)');
        logger.debug("   Services filter:", selectedServices.length > 0 ? selectedServices : '(none)');
        logger.debug("   Timestamp:", new Date().toISOString());
        
        const searchParams = { 
          query: query || undefined,
          location: location || undefined,
          services: selectedServices.length > 0 ? selectedServices : undefined,
          limit: 50
        };
        
        logger.debug("   Calling simpleDirectusApi.searchStylists with:", searchParams);
        
        const startTime = Date.now();
        const stylistsData = await simpleDirectusApi.searchStylists(searchParams);
        const endTime = Date.now();
        
        logger.info(`✅ Search completed in ${endTime - startTime}ms`);
        logger.info(`✅ Found ${stylistsData.length} stylist(s) in results`);

        // If no user-entered filters, also include featured stylists to match homepage section
        const noUserFilters = !(query && query.trim()) && !(location && location.trim()) && selectedServices.length === 0;
        let combinedStylists: StylistWithProfileData[] = stylistsData;

        if (noUserFilters) {
          logger.debug("✨ No filters provided – merging featured stylists into search results");
          const featured = await simpleDirectusApi.getFeaturedStylists(12);
          // De-duplicate by stylist.id, prefer entries that have richer data from search
          const byId = new Map<string | number, StylistWithProfileData>();
          featured.forEach((s) => byId.set(s.stylist.id, s));
          stylistsData.forEach((s) => byId.set(s.stylist.id, s));
          combinedStylists = Array.from(byId.values());
          logger.info(`✅ Combined stylists (search + featured): ${combinedStylists.length}`);
        }
        
        if (stylistsData.length === 0) {
          logger.warn('⚠️ No stylists found! Check browser console for detailed status information.');
          logger.warn('💡 Next steps:');
          logger.warn('   1. Check Directus Admin → stylist_profiles collection');
          logger.warn('   2. Verify stylist exists and has status="published"');
          logger.warn('   3. Look for debug logs above showing all stylists and their statuses');
        } else {
          logger.success(`✅ Successfully loaded ${stylistsData.length} stylist(s) to display`);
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
        
        setStylists(combinedStylists);
        
        // Initial state without distance (will be updated by the other useEffect)
        // We need to map to the expected type initially to avoid empty state flash if possible, 
        // but the other effect will run almost immediately.
        // For now, we can just let the other effect handle it since it depends on 'stylists'.
        
      } catch (err: any) {
        logger.error("❌ Error fetching stylists:", {
          message: err?.message || 'Unknown error',
          code: err?.code,
          errors: err?.errors,
          stack: err?.stack,
          raw: err
        });
        setError(err instanceof Error ? err : new Error('Failed to fetch stylists'));
        setIsError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStylists();
  }, [query, location, selectedServices, userLocation]);

  // Transform simple data to legacy format for StylistCard compatibility
  const transformStylistData = (stylistWithProfile: StylistWithProfileData): Stylist => {
    const { stylist, profile } = stylistWithProfile;
    
    return {
      id: String(stylist.id),
      name: (stylist.business_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown Stylist') as string,
      profile: {
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        avatar: profile.avatar 
          ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof profile.avatar === 'string' ? profile.avatar : (profile.avatar as any)?.directus_files_id || (profile.avatar as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
          : undefined
      },
      location: stylist.business_description || '',
      location_city: stylist.location_city || '',
      location_postal_code: stylist.location_postal_code || '',
      location_country: stylist.location_country || '',
      location_latitude: stylist.location_latitude,
      location_longitude: stylist.location_longitude,
      rating: stylist.ratings || 0,
      image: stylist.cover_image 
        ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof stylist.cover_image === 'string' ? stylist.cover_image : (stylist.cover_image as any)?.directus_files_id || (stylist.cover_image as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
        : profile.avatar 
          ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof profile.avatar === 'string' ? profile.avatar : (profile.avatar as any)?.directus_files_id || (profile.avatar as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
          : undefined,
      bio: profile.bio,
      specialties: stylist.badges || [],
      services: stylist.services?.map((s: any) => ({
        id: String(s.id),
        name: s.name,
        description: '',
        price: parseFloat(s.price),
        duration: s.duration_minutes || 60,
        currency: s.currency || 'EUR',
        is_active: true,
        requires_confirmation: false,
        cover_image: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })) || [],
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
    logger.debug(`🔄 processStylists useEffect triggered. stylists.length: ${stylists.length}`);
    if (stylists.length === 0) return;

    const processStylists = async () => {
      logger.debug("📍 Processing stylists for display...");
      
      // First transform all stylists to the display format
      const transformedStylists = stylists.map(s => {
        const transformed = transformStylistData(s);
        return {
          ...transformed,
          // Add temporary distance fields
          distance: null as number | null,
          distanceText: '',
          latitude: s.stylist.location_latitude,
          longitude: s.stylist.location_longitude
        };
      });

      if (userLocation) {
        logger.debug("📍 Calculating distances for stylists...");
        
        const locationsForCalc = stylists.map(s => ({
          id: s.stylist.id,
          latitude: s.stylist.location_latitude || 0,
          longitude: s.stylist.location_longitude || 0,
          name: s.stylist.business_name || 'Unknown',
          city: s.stylist.location_city,
          country: s.stylist.location_country
        }));

        const distances = calculateDistances(locationsForCalc, userLocation);
        
        // Merge distances
        const withDistances = transformedStylists.map(s => {
          const distInfo = distances.find(d => d.id === parseInt(s.id));
          return {
            ...s,
            distance: distInfo?.distance || null,
            distanceText: distInfo?.distanceText || ''
          };
        });
        
        setStylistsWithDistance(withDistances as any);
        logger.debug(`✅ Distances calculated and merged. Count: ${withDistances.length}`);
      } else {
        setStylistsWithDistance(transformedStylists as any);
        logger.debug(`✅ No user location, using transformed stylists. Count: ${transformedStylists.length}`);
      }
    };

    processStylists();
  }, [stylists, userLocation]);

  // Apply filters and sorting
  logger.debug(`📋 Starting filter logic. stylistsWithDistance length: ${stylistsWithDistance.length}`);
  logger.debug(`📋 Selected services:`, selectedServices);
  
  const filteredStylists = stylistsWithDistance.filter(stylist => {
    // Find the original stylist data - convert both to string for comparison
    const originalStylist = stylists.find(s => String(s.stylist.id) === String(stylist.id));
    if (!originalStylist) return false;

    // Filter by query (name/specialties/services search)
    if (query) {
      const searchTerm = query.toLowerCase();
      const matchesName = stylist.name?.toLowerCase().includes(searchTerm);
      const matchesBio = originalStylist.stylist.bio?.toLowerCase().includes(searchTerm);
      const matchesBusinessName = originalStylist.stylist.business_name?.toLowerCase().includes(searchTerm);
      const matchesHeadline = originalStylist.stylist.headline?.toLowerCase().includes(searchTerm);
      const matchesFirstName = originalStylist.stylist.first_name?.toLowerCase().includes(searchTerm);
      const matchesLastName = originalStylist.stylist.last_name?.toLowerCase().includes(searchTerm);
      // Also check if any of the stylist's services match the search term
      const services = originalStylist.stylist.services || [];
      const matchesServiceName = services.some((service: any) => {
        const serviceName = service?.services_id?.name || service?.name || '';
        const serviceDesc = service?.services_id?.description || service?.description || '';
        return serviceName.toLowerCase().includes(searchTerm) || serviceDesc.toLowerCase().includes(searchTerm);
      });
      if (!matchesName && !matchesBio && !matchesBusinessName && !matchesHeadline && !matchesFirstName && !matchesLastName && !matchesServiceName) return false;
    }

    // Filter by location (if you have location data)
    if (location) {
      const locationMatch = stylist.city?.toLowerCase().includes(location.toLowerCase()) ||
                           stylist.country?.toLowerCase().includes(location.toLowerCase()) ||
                           originalStylist.stylist.location_city?.toLowerCase().includes(location.toLowerCase());
      if (!locationMatch) return false;
    }

    // Filter by selected services (service IDs)
    if (selectedServices && selectedServices.length > 0) {
      const services = originalStylist.stylist.services || [];
      
      // Check if stylist offers at least one of the selected services
      const hasMatchingService = services.some((service: any) => {
        // Handle nested service structure: services_id.id
        const serviceId = service?.services_id?.id || service?.id;
        return selectedServices.includes(String(serviceId));
      });
      
      if (!hasMatchingService) {
        logger.debug(`🚫 Filtering out ${stylist.name} - doesn't offer selected services`);
        return false;
      }
    }

    return true;
  });

  logger.debug('📊 filteredStylists length:', filteredStylists.length);

  // Sort stylists
  const sortedStylists = [...filteredStylists].sort((a, b) => {
    // Find original stylist data for sorting - convert both to string for comparison
    const originalA = stylists.find(s => String(s.stylist.id) === String(a.id));
    const originalB = stylists.find(s => String(s.stylist.id) === String(b.id));
    
    // Featured stylists first, then by rating
    const aFeatured = originalA?.stylist.is_featured || false;
    const bFeatured = originalB?.stylist.is_featured || false;
    if (aFeatured && !bFeatured) return -1;
    if (!aFeatured && bFeatured) return 1;
    return (originalB?.stylist.ratings || 0) - (originalA?.stylist.ratings || 0);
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
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-8 bg-[#F5E6D3]/30 rounded-xl border border-[#4B2E2B]/10">
        <div className="bg-[#F5E6D3] p-4 rounded-full mb-4">
          <SearchIcon className="h-8 w-8 text-[#4B2E2B]/60" />
        </div>
        <h3 className="text-xl font-display font-bold text-[#4B2E2B] mb-2">
          No Stylists Found
        </h3>
        <p className="text-[#4B2E2B]/70 max-w-md mb-6">
          We couldn't find any stylists matching your specific criteria. Try adjusting your filters or search for a different location.
        </p>
        <Button 
          variant="outline" 
          onClick={() => {
            navigate('/search');
            window.location.reload();
          }}
          className="bg-[#F5E6D3] border-[#4B2E2B]/20 text-[#4B2E2B] hover:bg-[#4B2E2B]/10"
        >
          Clear Filters & Try Again
        </Button>
      </div>
    );
  }



  const gridCols = columns === 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className="space-y-6">
      {/* View Toggle & Filter Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#F5E6D3]/30 p-4 rounded-xl border border-[#4B2E2B]/10">
        <div className="flex items-center gap-2">
          <span className="text-sm text-[#4B2E2B]/60 hidden sm:inline-block">
            {sortedStylists.length} stylist{sortedStylists.length !== 1 ? 's' : ''} found
          </span>
        </div>

        <div className="flex bg-[#F5E6D3] p-1 rounded-lg border border-[#4B2E2B]/20">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              viewMode === 'grid' 
                ? 'bg-[#4B2E2B] text-[#F5E6D3] shadow-sm' 
                : 'text-[#4B2E2B]/70 hover:text-[#4B2E2B] hover:bg-[#4B2E2B]/5'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              viewMode === 'map' 
                ? 'bg-[#4B2E2B] text-[#F5E6D3] shadow-sm' 
                : 'text-[#4B2E2B]/70 hover:text-[#4B2E2B] hover:bg-[#4B2E2B]/5'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Map</span>
          </button>
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'map' ? (
        <div className="h-[600px] w-full rounded-xl overflow-hidden border border-[#4B2E2B]/10 shadow-lg">
          <StylistMap 
            stylists={sortedStylists.map(s => stylists.find(original => String(original.stylist.id) === String(s.id))).filter(Boolean) as StylistWithProfileData[]}
            isLoading={isLoading}
            isError={isError}
          />
        </div>
      ) : (
        <div className={`grid ${gridCols} gap-6 justify-items-center`}>
          {sortedStylists.map((stylist) => {
            logger.debug(`🎨 Rendering card for: ${stylist.name}`);
            
            return (
              <StylistCard
                key={stylist.id}
                stylist={stylist as any}
                onBookNow={(s) => navigate(`/stylists/${s.id}`)}
                showFavoriteButton={true}
                showTopRatedBadge={false}
                className="w-full"
              />
            );
          })}
        </div>
      )}
    </div>
  );
};