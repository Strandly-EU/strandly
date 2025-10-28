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
        
        // If no stylists found, use sample data for demonstration
        if (featuredStylists.length === 0) {
          logger.debug('🎭 No stylists found, using sample data for demonstration');
          const sampleStylists: StylistWithProfileData[] = [
            {
              stylist: {
                id: 1,
                user_id: 1,
                clerk_user_id: 'sample-1',
                business_name: 'Elite Hair Studio',
                headline: 'Professional Afro Hair Specialist',
                bio: 'Specializing in natural hair care and protective styles with over 5 years of experience.',
                ratings: 4.8,
                total_reviews: 24,
                total_bookings: 150,
                years_experience: 5,
                specialities: ['Braids', 'Natural Hair Care', 'Protective Styles'],
                badges: ['Top Rated', 'Natural Hair Expert'],
                is_featured: true,
                is_verified: true,
                status: 'published',
                account_type: 'business',
                cover_image: undefined,
                portfolio: [],
                social_instagram: 'elite_hair_studio',
                social_website: 'https://elitehair.com',
                location_latitude: 52.3676,
                location_longitude: 4.9041,
                date_created: new Date().toISOString(),
                date_updated: new Date().toISOString()
              },
              profile: {
                id: "1",
                user_id: "1",
                first_name: 'Sarah',
                last_name: 'Johnson',
                phone_number: '+31 6 12345678',
                avatar: undefined,
                bio: 'Passionate about helping clients embrace their natural beauty.',
                date_created: new Date().toISOString(),
                date_updated: new Date().toISOString()
              }
            },
            {
              stylist: {
                id: 2,
                user_id: 2,
                clerk_user_id: 'sample-2',
                business_name: 'Crown & Glory',
                headline: 'Master Braider & Stylist',
                bio: 'Expert in intricate braiding techniques and hair care for all hair types.',
                ratings: 4.9,
                total_reviews: 18,
                total_bookings: 120,
                years_experience: 7,
                specialities: ['Box Braids', 'Cornrows', 'Twists'],
                badges: ['Master Braider', 'Client Favorite'],
                is_featured: true,
                is_verified: true,
                status: 'published',
                account_type: 'business',
                cover_image: undefined,
                portfolio: [],
                social_instagram: 'crown_glory_hair',
                social_website: 'https://crownandglory.com',
                location_latitude: 52.3676,
                location_longitude: 4.9041,
                date_created: new Date().toISOString(),
                date_updated: new Date().toISOString()
              },
              profile: {
                id: "2",
                user_id: "2",
                first_name: 'Aisha',
                last_name: 'Williams',
                phone_number: '+31 6 87654321',
                avatar: undefined,
                bio: 'Creating beautiful, healthy hair transformations one client at a time.',
                date_created: new Date().toISOString(),
                date_updated: new Date().toISOString()
              }
            },
            {
              stylist: {
                id: 3,
                user_id: 3,
                clerk_user_id: 'sample-3',
                business_name: 'Natural Beauty Hub',
                headline: 'Natural Hair Care Specialist',
                bio: 'Dedicated to promoting healthy natural hair through proper care and styling.',
                ratings: 4.7,
                total_reviews: 32,
                total_bookings: 200,
                years_experience: 6,
                specialities: ['Natural Hair Care', 'Wash & Go', 'Hair Health'],
                badges: ['Natural Hair Expert', 'Hair Health Specialist'],
                is_featured: true,
                is_verified: true,
                status: 'published',
                account_type: 'business',
                cover_image: undefined,
                portfolio: [],
                social_instagram: 'natural_beauty_hub',
                social_website: 'https://naturalbeautyhub.com',
                location_latitude: 52.3676,
                location_longitude: 4.9041,
                date_created: new Date().toISOString(),
                date_updated: new Date().toISOString()
              },
              profile: {
                id: "3",
                user_id: "3",
                first_name: 'Zara',
                last_name: 'Brown',
                phone_number: '+31 6 11223344',
                avatar: undefined,
                bio: 'Empowering clients to love and care for their natural hair.',
                date_created: new Date().toISOString(),
                date_updated: new Date().toISOString()
              }
            }
          ];
          setStylists(sampleStylists);
        } else {
          setStylists(featuredStylists);
        }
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
  const transformStylistData = (stylistWithProfile: StylistWithProfileData): Stylist => {
    const { stylist, profile } = stylistWithProfile;
    
    return {
      id: String(stylist.id),
      name: stylist.business_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim(),
      // first_name: profile.first_name, // These properties don't exist in Stylist interface
      // last_name: profile.last_name,
      profile: {
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        avatar: profile.avatar
      },
      location: stylist.business_description || '',
      rating: stylist.ratings || 0,
      image: stylist.cover_image || profile.avatar,
      bio: profile.bio,
      specialties: stylist.badges || [],
      social_whatsapp: '',
      social_instagram: stylist.social_instagram,
      social_facebook: stylist.social_links?.facebook || '',
      social_website: stylist.social_website,
      availability: stylist.availability,
      isBusiness: stylist.account_type === 'business',
      is_featured: stylist.is_featured || false,
      // Map skills for compatibility
      // skills: stylist.badges?.map((badge, index) => ({
      //   id: index,
      //   stylists_id: stylist.id,
      //   services_id: {
      //     name: badge,
      //     description: '',
      //     price: '0'
      //   }
      // })) || []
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
  const totalGroups = Math.ceil(transformedStylists.length / 3);

  logger.debug('🎠 Carousel debug:', {
    totalStylists: transformedStylists.length,
    totalGroups,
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
        <Carousel className="w-full" opts={{ align: "center", loop: true }}>
          <CarouselContent className="-ml-1 md:-ml-2">
            {Array.from({ length: totalGroups }).map((_, groupIndex) => {
              const groupStylists = transformedStylists.slice(groupIndex * 3, (groupIndex + 1) * 3);
              logger.debug(`🎠 Group ${groupIndex}:`, groupStylists.map(s => s.name));
              
              return (
                <CarouselItem key={groupIndex} className="pl-1 md:pl-2">
                  <div className="flex justify-center items-center gap-3 md:gap-4">
                    {groupStylists.map((stylist) => (
                      <div key={stylist.id} className="flex-shrink-0 w-80 max-w-sm">
                        <StylistCard
                          stylist={stylist}
                          onBookNow={handleBookNow}
                          onToggleFavorite={handleToggleFavorite}
                          showFavoriteButton={true}
                          showTopRatedBadge={stylist.isTopRated || false}
                          className="h-full w-full"
                        />
                      </div>
                    ))}
                  </div>
                </CarouselItem>
              );
            })}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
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
