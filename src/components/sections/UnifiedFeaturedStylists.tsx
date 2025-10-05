import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";
import { useNavigate } from "react-router-dom";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { LoadingSpinner, LoadingGrid, ErrorState } from "@/components/ui/loading-spinner";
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
    console.log("Toggling favorite for stylist:", stylistId);
    // TODO: Implement favorite toggle logic
  };

  // Fetch featured stylists using unified API
  useEffect(() => {
    const fetchFeaturedStylists = async () => {
      try {
        setIsLoading(true);
        setIsError(false);
        setError(null);
        
        console.log("🔄 Fetching featured stylists from simple API...");
        const featuredStylists = await simpleDirectusApi.getFeaturedStylists(6);
        
        console.log(`✅ Fetched ${featuredStylists.length} featured stylists from simple API`);
        setStylists(featuredStylists);
      } catch (err) {
        console.error("❌ Failed to fetch featured stylists:", err);
        setIsError(true);
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeaturedStylists();
  }, []);

  // Transform simple data to legacy format for StylistCard compatibility
  const transformStylistData = (stylistWithProfile: StylistWithProfileData): Stylist => {
    const { stylist, profile } = stylistWithProfile;
    
    return {
      id: parseInt(stylist.id) || Math.random(),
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
        <LoadingGrid />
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
        <ErrorState error={error} />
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

      <Carousel className="w-full">
        <CarouselContent className="-ml-2 md:-ml-4">
          {transformedStylists.map((stylist) => (
            <CarouselItem key={stylist.id} className="pl-2 md:pl-4">
              <StylistCard
                stylist={stylist}
                onBookNow={handleBookNow}
                onToggleFavorite={handleToggleFavorite}
                showFavoriteButton={true}
                showTopRatedBadge={stylist.is_featured}
                className="h-full"
              />
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>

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
