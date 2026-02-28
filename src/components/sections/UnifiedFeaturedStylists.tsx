import { logger } from '@/utils/logger';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { useNavigate } from "react-router-dom";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { ErrorState } from "@/components/ui/loading-spinner";
import { simpleDirectusApi, type StylistWithProfileData } from "@/lib/simple-directus-api";

export const UnifiedFeaturedStylists = () => {
  const navigate = useNavigate();
  const [stylists, setStylists] = useState<StylistWithProfileData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const handleBookNow = (stylist: Stylist) => {
    navigate(`/stylists/${stylist.id}`);
  };

  const handleToggleFavorite = (stylistId: string) => {
    logger.debug("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic
  };

  // Fetch featured stylists using unified API
  useEffect(() => {
    const fetchFeaturedStylists = async () => {
      try {
        setIsLoading(true);
        setIsError(false);
        setError(null);
        
        logger.debug("🔄 Fetching featured stylists from simple API...");
        const featuredStylists = await simpleDirectusApi.getFeaturedStylists(6);
        
        logger.debug(`✅ Fetched ${featuredStylists.length} featured stylists from simple API`);
        logger.debug('📊 Featured stylists data:', featuredStylists);
        
        setStylists(featuredStylists);
      } catch (err) {
        logger.error("❌ Failed to fetch featured stylists:", err);
        setIsError(true);
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeaturedStylists();
  }, []);

  // Transform simple data to legacy format for StylistCard compatibility
  // This matches the transformation used in UnifiedStylistGrid for consistency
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

  if (isLoading) {
    return (
      <div className="py-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
            Featured Stylists
          </h2>
          <p className="text-muted-foreground">
            Discover our top-rated hair specialists
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="bg-card rounded-2xl border border-border/30 p-6 animate-pulse">
              <div className="aspect-[4/3] bg-muted rounded-xl mb-4"></div>
              <div className="space-y-3">
                <div className="h-6 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
                <div className="h-4 bg-muted rounded w-2/3"></div>
                <div className="flex gap-2">
                  <div className="h-6 bg-muted rounded w-16"></div>
                  <div className="h-6 bg-muted rounded w-20"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
            Featured Stylists
          </h2>
          <p className="text-muted-foreground">
            Discover our top-rated hair specialists
          </p>
        </div>
        <div className="text-center">
          <ErrorState title="Error Loading Featured Stylists" message={error?.message || "Failed to load featured stylists"} />
        </div>
      </div>
    );
  }

  if (stylists.length === 0) {
    return (
      <div className="py-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
            Featured Stylists
          </h2>
          <p className="text-muted-foreground">
            Discover our top-rated hair specialists
          </p>
        </div>
        <div className="text-center">
          <p className="text-muted-foreground mb-4">No featured stylists available at the moment.</p>
          <Button 
            variant="outline" 
            onClick={() => window.location.reload()}
            className="bg-background"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const transformedStylists = stylists.map(transformStylistData);

  logger.debug('🎠 Carousel debug:', {
    totalStylists: transformedStylists.length,
    transformedStylists: transformedStylists.map(s => ({ id: s.id, name: s.name }))
  });

  return (
    <div className="py-16 flex flex-col items-center justify-center">
      <div className="text-center mb-8 max-w-4xl mx-auto px-4">
        <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-4">
          Featured Stylists
        </h2>
        <p className="text-muted-foreground">
          Discover our top-rated hair specialists
        </p>
      </div>

      <div className="w-full max-w-6xl mx-auto px-4">
        <Carousel className="w-full" opts={{ align: "start", loop: true }}>
          <CarouselContent className="-ml-4">
            {transformedStylists.map((stylist) => (
              <CarouselItem key={stylist.id} className="pl-4 sm:basis-1/2 lg:basis-1/3">
                <div className="p-1">
                  <StylistCard
                    stylist={stylist}
                    onBookNow={handleBookNow}
                    onToggleFavorite={handleToggleFavorite}
                    showFavoriteButton={true}
                    showTopRatedBadge={stylist.isTopRated || false}
                    className="h-full w-full"
                  />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden sm:flex" />
          <CarouselNext className="hidden sm:flex" />
        </Carousel>
      </div>

      <div className="text-center mt-8">
        <Button 
          variant="hero" 
          size="lg"
          onClick={() => navigate('/search')}
          className="bg-strandly-gold hover:bg-strandly-gold/90 text-white"
        >
          View All Stylists
        </Button>
      </div>
    </div>
  );
};
