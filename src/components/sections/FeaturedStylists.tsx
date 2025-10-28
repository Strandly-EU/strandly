import { logger } from '@/utils/logger';

import { Button } from "@/components/ui/button";
import { StylistCard, type Stylist } from "@/components/ui/stylist-card";

import { useNavigate } from "react-router-dom";
import { usePwaFeaturedStylistsWithProfiles } from "@/hooks/use-directus";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { ErrorState } from "@/components/ui/loading-spinner";
import { getDirectusAssetUrl } from "@/lib/directus-blog";

export const FeaturedStylists = () => {
  const handleBookNow = (stylist: Stylist) => {

    // Navigate to the stylist profile page
    navigate(`/stylists/${stylist.id}`);
  };
  const navigate = useNavigate();
  const handleToggleFavorite = (stylistId: string) => {
    logger.debug("Toggling favorite for stylist:", stylistId);
  };

  const { data: apiStylists = [], isLoading, isError, error } = usePwaFeaturedStylistsWithProfiles();

  // Map service groups to actual service names
  const mapServiceGroupsToServices = (serviceGroups: string[] | null): string[] => {
    if (!serviceGroups) return [];
    
    const serviceGroupMap: Record<string, string[]> = {
      "Treatments": ["Olaplex Treatment", "Hair Treatment & Deep Conditioning", "Relaxer Treatment"],
      "Styling": ["Silk Press", "Silk Press & Trim", "Full Head Highlights"],
      "Braids": ["Braiding (Small)", "Braiding (Medium)", "Braiding (Large)", "Twists & Coils", "Braids & Extensions Consultation"],
      "Wigs": ["Extensions Installation"],
      "Cuts": ["Haircut & Shape"],
      "Wash": ["Afro Hair Wash & Style"]
    };

    const services = serviceGroups.flatMap(group => serviceGroupMap[group] || []);
    logger.debug(`Featured - Service groups ${serviceGroups} mapped to services:`, services);
    return services;
  };

  const data: Stylist[] = apiStylists.map((s: any) => {
    const fullName = [s.first_name, s.last_name].filter(Boolean).join(" ") || undefined;
    const profileImage = getDirectusAssetUrl(s?.profile?.avatar) || undefined;
    const coverImage = getDirectusAssetUrl(s?.cover_image) || undefined;
    const services = mapServiceGroupsToServices(s.service_group_order);
    
    // Debug logging
    logger.debug(`Featured Stylist ${s.id} (${fullName}):`, {
      service_group_order: s.service_group_order,
      mapped_services: services,
      is_featured: s.is_featured
    });
    
    return {
      id: s.id,
      name: fullName || undefined,
      location: [s.location_address, s.location_city, s.location_country].filter(Boolean).join(", ") || undefined,
      rating: typeof s.ratings === 'number' ? s.ratings : undefined,
      image: profileImage || coverImage || undefined,
      isTopRated: Boolean(s.is_featured) || (typeof s.ratings === 'number' ? s.ratings >= 4.5 : false),
      isFavorite: false,
      bio: s.bio,
      specialties: s.badges,
      services: services.map((serviceName: string, index: number) => ({
        id: String(index + 1),
        name: serviceName,
        description: '',
        price: 0,
        duration: 60,
        currency: 'USD',
        is_active: true,
        requires_confirmation: false,
        cover_image: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })),
    };
  });

  return (
    <section className="py-16 sm:py-20 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-prata font-bold text-foreground mb-4">
            Featured Stylists
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover top-rated Afro hair specialists in your area
          </p>
        </div>

        {isError ? (
          <ErrorState
            title="Error Loading Featured Stylists"
            message={error?.message || "We couldn't load the featured stylists. Please try again later."}
            onRetry={() => window.location.reload()}
          />
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-gray-200 rounded-lg h-64 w-full"></div>
                <div className="mt-4 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">✨</div>
            <h3 className="text-xl font-display text-foreground mb-2">No Featured Stylists</h3>
            <p className="font-body text-muted-foreground">
              We're working on featuring amazing stylists. Check back soon!
            </p>
          </div>
        ) : data.length <= 3 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {data.map((stylist) => (
              <StylistCard
                key={stylist.id}
                stylist={stylist}
                onBookNow={handleBookNow}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        ) : (
          <Carousel className="relative">
            <CarouselContent>
              {data.map((stylist) => (
                <CarouselItem key={stylist.id} className="md:basis-1/2 lg:basis-1/3">
                  <StylistCard
                    stylist={stylist}
                    onBookNow={handleBookNow}
                    onToggleFavorite={handleToggleFavorite}
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="hidden lg:flex" />
            <CarouselNext className="hidden lg:flex" />
          </Carousel>
        )}
     {/* Call to Action Button */}
     <div className="mt-8 animate-slide-up delay-200 flex justify-center">
        <Button
          variant="outline"
          size="xl"
          className="font-open-sans font-bold border-cocoa-brown text-cocoa-brown hover:bg-cocoa-brown/10 px-8 py-4 text-lg"
          onClick={() => navigate('/search')}
        >
          View All Stylists
        </Button>
      </div>

      </div>
    </section>
  );
};