import { logger } from '@/utils/logger';

import { useParams, Link } from "react-router-dom";
import { usePwaReviews } from "@/hooks/use-directus";
import { useQuery } from "@tanstack/react-query";
import { simpleDirectusApi, type SimpleService } from "@/lib/simple-directus-api";
import { HeaderSimple } from "@/components/layout/HeaderSimple";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Instagram, Facebook, Globe, Star, Clock, Euro, Tag, Award, ThumbsUp, Loader2, Image as ImageIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getDirectusAssetUrl } from "@/lib/directus-blog";
import BookingButton from "@/components/booking/BookingButton";
import { Service } from "@/components/booking/BookingModal";
import { PortfolioGallery } from "@/components/shared/PortfolioGallery";
import { LocationLabel } from "@/components/shared/LocationLabel";
import { formatPrice } from "@/lib/location-utils";
import { StylistLocationMap } from "@/components/search/StylistLocationMap";

// No placeholder data: rely strictly on API responses

export default function StylistProfile() {
  const { id } = useParams<{ id: string }>();
  
  // Use simple-directus-api to fetch stylist data
  const { data: stylistData, isLoading: isLoadingStylist, isError: isErrorStylist } = useQuery({
    queryKey: ["stylist-with-profile", id],
    queryFn: async () => {
      if (!id) throw new Error('No stylist ID provided');
      const data = await simpleDirectusApi.getStylistById(id);
      return data;
    },
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  });
  
  const { data: reviews, isLoading: isLoadingReviews } = usePwaReviews(id || '');

  // Convert StylistWithProfileData to the expected format
  const stylistToRender = stylistData ? {
    id: stylistData.stylist.id,
    user_id: stylistData.stylist.user_id,
    business_name: stylistData.stylist.business_name || 'Unnamed Stylist',
    stylist_name: stylistData.stylist.business_name || `${stylistData.profile.first_name || ''} ${stylistData.profile.last_name || ''}`.trim(),
    location_city: stylistData.stylist.location_city || '',
    location_country: stylistData.stylist.location_country || '',
    location_postal_code: stylistData.stylist.location_postal_code || '',
    location_latitude: stylistData.stylist.location_latitude,
    location_longitude: stylistData.stylist.location_longitude,
    business_address: '', // Redacted
    business_phone: stylistData.stylist.social_links?.phone || '',
    business_email: stylistData.stylist.social_links?.email || '',
    ratings: stylistData.stylist.ratings,
    badges: stylistData.stylist.badges,
    bio: stylistData.stylist.bio,
    headline: stylistData.stylist.headline,
    cover_image: stylistData.stylist.cover_image,
    portfolio: stylistData.stylist.portfolio,
    social_instagram: stylistData.stylist.social_instagram,
    social_facebook: stylistData.stylist.social_links?.facebook || '',
    social_website: stylistData.stylist.social_website,
    social_whatsapp: stylistData.stylist.social_links?.whatsapp || '',
    availability: stylistData.stylist.availability || {},
    specialities: stylistData.stylist.specialities,
    achievements: stylistData.stylist.badges || [],
    years_experience: stylistData.stylist.years_experience,
    experience_description: stylistData.stylist.bio,
    total_bookings: stylistData.stylist.total_bookings,
    stylist_profile_picture_url: stylistData.stylist.cover_image,
    clerk_user_id: stylistData.stylist.clerk_user_id,
    user: {
      id: stylistData.profile.id,
      first_name: stylistData.profile.first_name,
      last_name: stylistData.profile.last_name,
      phone_number: stylistData.profile.phone_number,
      avatar: stylistData.profile.avatar,
      bio: stylistData.profile.bio,
      date_created: stylistData.profile.date_created,
      date_updated: stylistData.profile.date_updated,
    }
  } : null;

  // Fetch services for the stylist
  const { data: stylistServices, isLoading: isLoadingServices } = useQuery({
    queryKey: ["stylist-services", id],
    queryFn: async () => {
      if (!id) return [];
      const services = await simpleDirectusApi.getServices(Number(id));
      return services;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  // Convert services data to Service interface format
  const convertToServices = (servicesData: SimpleService[]): Service[] => {
    return servicesData.map((service) => ({
      id: String(service.id),
      name: service.name,
      price: service.price || 'Contact for pricing',
      duration: service.duration_minutes || 60, // Default duration
      description: service.description || 'Professional styling service',
      cover: service.cover,
      price_is_from: service.price_is_from,
      requires_confirmation: service.requires_confirmation
    }));
  };

  const services = stylistServices ? convertToServices(stylistServices) : [];

  // Handle loading state
  if (isLoadingStylist) {
    return (
      <div className="min-h-screen bg-background">
        <HeaderSimple />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-[300px] w-full rounded-xl mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
            <div className="space-y-8">
              <Skeleton className="h-96 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Handle error state or stylist not found
  if (isErrorStylist || !stylistToRender) {
    return (
      <div className="min-h-screen bg-background">
        <HeaderSimple />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-2xl mx-auto text-center">
            <div className="bg-card rounded-2xl overflow-hidden border border-border/30 p-12">
              <div className="w-16 h-16 rounded-full bg-cocoa-brown/10 flex items-center justify-center mx-auto mb-4">
                <ImageIcon className="h-8 w-8 text-cocoa-brown" />
              </div>
              <h1 className="font-display text-3xl text-foreground mb-4">Stylist Not Found</h1>
              <p className="font-body text-muted-foreground mb-6">
                The stylist you're looking for doesn't exist or has been removed.
              </p>
              <Button asChild>
                <Link to="/search">Browse Other Stylists</Link>
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Use only API data
  const stylistName = stylistToRender.business_name || stylistToRender.stylist_name || `${stylistToRender.user?.first_name || ''} ${stylistToRender.user?.last_name || ''}`.trim() || 'Unnamed Stylist';
  
  // Location-related hooks and logic are now handled by LocationLabel component

  const stylistRating = typeof stylistToRender?.ratings === 'number' ? stylistToRender.ratings : null;
  
  // Debug cover image data
  logger.debug('🔍 StylistProfile: Cover image data:', {
    cover_image: stylistToRender.cover_image,
    cover_image_type: typeof stylistToRender.cover_image,
    user_avatar: stylistToRender.user?.avatar,
    user_avatar_type: typeof stylistToRender.user?.avatar
  });
  
  // Debug availability and social media data
  logger.debug('🔍 StylistProfile: Availability data:', {
    availability: stylistToRender.availability,
    availability_type: typeof stylistToRender.availability,
    availability_keys: stylistToRender.availability ? Object.keys(stylistToRender.availability) : 'N/A'
  });
  
  logger.debug('🔍 StylistProfile: Social media data:', {
    social_instagram: stylistToRender.social_instagram,
    social_facebook: stylistToRender.social_facebook,
    social_website: stylistToRender.social_website,
    social_whatsapp: stylistToRender.social_whatsapp
  });
  
  // Try manual URL construction first (same as StylistDashboard)
  // Helper to get proper Directus URL for assets
  const getAssetBaseUrl = () => {
    const envUrl = import.meta.env.VITE_DIRECTUS_URL;
    // In production on Strandly domain, use direct API
    if (typeof window !== 'undefined' && window.location.hostname.includes('strandlyeu.com') && envUrl === '/api') {
      return 'https://api.strandlyeu.com';
    }
    // Use getDirectusAssetUrl which handles this properly
    return '';
  };

  let stylistImage = '';
  if (stylistToRender.cover_image) {
    const baseUrl = getAssetBaseUrl();
    if (baseUrl) {
      const assetId = typeof stylistToRender.cover_image === 'string' 
        ? stylistToRender.cover_image
        : (stylistToRender.cover_image as any)?.directus_files_id || (stylistToRender.cover_image as any)?.id;
      stylistImage = `${baseUrl}/assets/${assetId}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`;
    } else {
      stylistImage = getDirectusAssetUrl(stylistToRender.cover_image) || '';
    }
  } else if (stylistToRender.user?.avatar) {
    const baseUrl = getAssetBaseUrl();
    if (baseUrl) {
      const assetId = typeof stylistToRender.user.avatar === 'string' 
        ? stylistToRender.user.avatar
        : (stylistToRender.user.avatar as any)?.directus_files_id || (stylistToRender.user.avatar as any)?.id;
      stylistImage = `${baseUrl}/assets/${assetId}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`;
    } else {
      stylistImage = getDirectusAssetUrl(stylistToRender.user.avatar) || '';
    }
  }
  
  // Fallback to getDirectusAssetUrl if manual construction fails
  if (!stylistImage) {
    stylistImage = getDirectusAssetUrl(stylistToRender.cover_image) || getDirectusAssetUrl(stylistToRender.user?.avatar) || '';
  }
  
  logger.debug('🔍 StylistProfile: Generated image URL:', stylistImage);

  // Availability rendering
  const days: Array<{ key: keyof NonNullable<any>; label: string }> = [
    { key: 'monday', label: 'Mon' },
    { key: 'tuesday', label: 'Tue' },
    { key: 'wednesday', label: 'Wed' },
    { key: 'thursday', label: 'Thu' },
    { key: 'friday', label: 'Fri' },
    { key: 'saturday', label: 'Sat' },
    { key: 'sunday', label: 'Sun' },
  ];

  const portfolioIds: string[] = Array.isArray(stylistToRender.portfolio)
    ? (stylistToRender.portfolio as any[])
        .map((p) => (typeof p === 'string' ? p : (p?.directus_files_id || p?.id || p?.file)))
        .filter(Boolean)
    : [];
  const portfolioUrls = portfolioIds.map((fid) => getDirectusAssetUrl(fid)).filter(Boolean) as string[];

  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: hero + services stacked */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card rounded-2xl overflow-hidden border border-border/30">
              {stylistImage ? (
                <img 
                  src={stylistImage} 
                  alt={stylistName || 'Stylist'} 
                  className="w-full h-72 sm:h-96 object-cover"
                  onError={(e) => {
                    logger.error('❌ Image failed to load:', stylistImage);
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    // Show fallback by hiding the image
                  }}
                />
              ) : null}
              {!stylistImage && (
                <div className="w-full h-72 sm:h-96 flex flex-col items-center justify-center text-muted-foreground bg-gradient-to-br from-warm-white to-warm-beige">
                  <div className="w-16 h-16 rounded-full bg-cocoa-brown/10 flex items-center justify-center mb-3">
                    <ImageIcon className="h-7 w-7 text-cocoa-brown" />
                  </div>
                  <p className="font-display text-lg text-foreground mb-1">No Photo Available</p>
                  <p className="font-body text-sm text-muted-foreground">This stylist hasn't added a profile image yet.</p>
                </div>
              )}
              <div className="p-6 space-y-2">
                <h1 className="font-display text-3xl sm:text-4xl text-foreground">{stylistName || 'Unnamed Stylist'}</h1>
                <LocationLabel 
                  latitude={stylistToRender.location_latitude}
                  longitude={stylistToRender.location_longitude}
                  city={stylistToRender.location_city}
                  country={stylistToRender.location_country}
                  postalCode={stylistToRender.location_postal_code}
                />
                {typeof stylistRating === 'number' && (
                  <div className="flex items-center gap-1 mt-2">
                    <Star className="w-4 h-4 fill-cocoa-brown text-cocoa-brown" />
                    <span className="font-body text-sm font-medium text-cocoa-brown">
                      {stylistRating.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Divider */}
            <hr className="my-8 border-border/40" />

            {/* Services / Reviews Tabs */}
            <section className="bg-card rounded-2xl border border-border/30 p-6">
              <Tabs defaultValue="services">
                <div className="flex items-center justify-between">
                  <TabsList className="bg-transparent p-0 h-auto">
                    <TabsTrigger value="services" className="px-0 mr-6 data-[state=active]:shadow-none data-[state=active]:bg-transparent">
                      <span className="font-display text-xl text-foreground">Services</span>
                      <span className="ml-2 inline-flex items-center justify-center rounded-full bg-muted px-2 py-0.5 text-xs font-body text-muted-foreground">
                        {isLoadingServices ? <Skeleton className="h-4 w-8" /> : services?.length || 0}
                      </span>
                    </TabsTrigger>
                    <TabsTrigger value="reviews" className="px-0 data-[state=active]:shadow-none data-[state=active]:bg-transparent">
                      <span className="font-display text-xl text-foreground">Reviews</span>
                      <span className="ml-2 inline-flex items-center justify-center rounded-full bg-muted px-2 py-0.5 text-xs font-body text-muted-foreground">
                        {isLoadingReviews ? <Skeleton className="h-4 w-8" /> : reviews?.length || 0}
                      </span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* Skills row - Show services as skills */}
                {services && services.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {services.map((service: any) => (
                      <Badge key={service.id} className="font-body text-xs">
                        {service.name}
                      </Badge>
                    ))}
                  </div>
                )}

                <TabsContent value="services" className="mt-4">
                  {isLoadingServices ? (
                    <div className="min-h-[220px] flex items-center justify-center">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span className="font-body text-sm">Loading services…</span>
                      </div>
                    </div>
                  ) : (services && services.length > 0) ? (
                        <div className="space-y-4">
                          {services.map((service: any) => (
                        <Card key={service.id} className="overflow-hidden hover:shadow-lg transition-shadow border-border/30">
                          <div className="flex flex-col md:flex-row">
                            {service.cover && (
                              <div className="w-full md:w-48 lg:w-64 h-48 md:h-auto shrink-0 relative overflow-hidden bg-muted">
                                <img 
                                  src={getDirectusAssetUrl(service.cover)} 
                                  alt={service.name}
                                  className="absolute inset-0 w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <div className="flex-1 p-6">
                              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                <div className="flex-1 space-y-3">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <h3 className="font-display text-xl text-foreground mb-2">{service.name}</h3>
                                      {service.price_is_from && (
                                        <Badge className="mb-2 font-body">
                                          <Tag className="h-3 w-3 mr-1" />
                                          From {formatPrice(service.price)}
                                        </Badge>
                                      )}
                                    </div>
                                    {service.requires_confirmation && (
                                      <Badge className="bg-amber-600 text-white font-body">
                                        <ThumbsUp className="h-3 w-3 mr-1" />
                                        Confirmation Required
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  {service.description && (
                                    <p className="font-body text-muted-foreground text-sm leading-relaxed line-clamp-3">
                                      {service.description}
                                    </p>
                                  )}
                                  
                                  <div className="flex flex-wrap items-center gap-4 mt-4">
                                    <div className="flex items-center gap-1.5 text-foreground font-display text-lg">
                                      <Euro className="h-4 w-4 text-cocoa-brown" />
                                      <span>{formatPrice(service.price)}</span>
                                    </div>
                                    {service.duration && (
                                      <div className="flex items-center gap-1.5 text-muted-foreground font-body text-sm">
                                        <Clock className="h-3.5 w-3.5" />
                                        <span>
                                          {service.duration >= 60 
                                            ? `${Math.floor(service.duration / 60)}h ${service.duration % 60}m` 
                                            : `${service.duration}m`
                                          }
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="shrink-0">
                                  <BookingButton
                                    stylist={{
                                      id: String(stylistToRender.id),
                                      name: stylistName,
                                      services: services
                                    }}
                                    showIcon={false}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-display text-lg text-muted-foreground mb-2">No Services Yet</h3>
                      <p className="font-body text-muted-foreground">
                        This stylist hasn't listed any services yet. Please check back later.
                      </p>
                    </div>
                  )}
                </TabsContent>

                    <TabsContent value="reviews" className="mt-4">
                      {isLoadingReviews ? (
                        <div className="min-h-[220px] flex items-center justify-center">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <span className="font-body text-sm">Loading reviews…</span>
                          </div>
                        </div>
                      ) : (reviews && reviews.length > 0) ? (
                    <div className="space-y-4">
                      {reviews.map((review: any) => (
                        <Card key={review.id} className={`p-6 ${review.is_featured ? 'border-cocoa-brown/30 bg-cocoa-brown/5' : ''}`}>
                          <div className="space-y-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star 
                                      key={i} 
                                      className={`w-4 h-4 ${
                                        i < Math.floor(review.rating || 5) 
                                          ? 'fill-cocoa-brown text-cocoa-brown' 
                                          : 'text-muted-foreground/30'
                                      }`} 
                                    />
                                  ))}
                                </div>
                                {typeof review.rating === 'number' && (
                                  <span className="font-display text-lg text-foreground">
                                    {review.rating.toFixed(1)}
                                  </span>
                                )}
                                {review.is_featured && (
                                  <Badge className="bg-cocoa-brown text-white font-body text-xs">
                                    <Award className="h-3 w-3 mr-1" />
                                    Featured
                                  </Badge>
                                )}
                              </div>
                              <span className="font-body text-sm text-muted-foreground">
                                {new Date(review.created_at).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </span>
                            </div>
                            
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-body font-semibold text-foreground">
                                  {review.customer_name}
                                </span>
                                {review.service_name && (
                                  <Badge className="font-body text-xs">
                                    {review.service_name}
                                  </Badge>
                                )}
                              </div>
                              
                              {review.comment && (
                                <p className="font-body text-foreground leading-relaxed">
                                  {review.comment}
                                </p>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-display text-lg text-muted-foreground mb-2">No Reviews Yet</h3>
                      <p className="font-body text-muted-foreground">
                        This stylist doesn't have any reviews yet. Be the first to leave one!
                      </p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </section>
          </div>
          
          {/* Divider */}
          <hr className="my-8 border-border/40 lg:hidden" />
          
          <aside className="space-y-6">
            <div className="bg-card rounded-2xl border border-border/30 p-6">
              {/* Map */}
              <div className="rounded-xl overflow-hidden mb-3">
                <StylistLocationMap stylist={{ ...stylistToRender }} />
              </div>
                <LocationLabel 
                  latitude={stylistToRender.location_latitude}
                  longitude={stylistToRender.location_longitude}
                  city={stylistToRender.location_city}
                  country={stylistToRender.location_country}
                  postalCode={stylistToRender.location_postal_code}
                />

              <hr className="my-6 border-border/40" />

              {/* Contact & Hours - Hidden for privacy */}
              {/* <h3 className="font-display text-xl text-foreground mb-3">Contact Details</h3> */}
              
              {/* Contact Button - Hidden for privacy */}
              {/* {bestContactHref ? (
                <a href={bestContactHref} target="_blank" rel="noreferrer">
                  <Button className="w-full mb-4">
                    <Phone className="h-4 w-4 mr-2" />
                    Contact Stylist
                  </Button>
                </a>
              ) : (
                <div className="w-full mb-4 p-4 bg-muted/30 rounded-lg border border-dashed border-border/50">
                  <div className="text-center">
                    <Phone className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                    <p className="font-body text-sm text-muted-foreground">Contact information not provided</p>
                  </div>
                </div>
              )} */}

              {/* Business Hours */}
              <div className="space-y-3">
                <hr className="my-6 border-border/40" />
                <h4 className="font-display text-lg text-foreground">Business Hours</h4>
                {stylistToRender.availability && Object.keys(stylistToRender.availability).length > 0 ? (
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 font-body text-sm">
                    {days.map(({ key, label }) => {
                      // Parse availability data if it's a string (like in StylistDashboard)
                      let availabilityData = stylistToRender.availability;
                      if (typeof availabilityData === 'string') {
                        try {
                          availabilityData = JSON.parse(availabilityData);
                        } catch (e) {
                          logger.error('Failed to parse availability data:', e);
                        }
                      }
                      
                      const value = (availabilityData as any)?.[key];
                      logger.debug(`🔍 Business Hours Debug - ${label}:`, {
                        key,
                        value,
                        value_type: typeof value,
                        value_keys: value ? Object.keys(value) : 'N/A'
                      });
                      
                      // Handle the correct data structure: { open: '08:00', close: '17:00', closed: false }
                      const text = value?.closed ? 'Closed' : (value?.open && value?.close ? `${value.open} – ${value.close}` : 'Not available');
                      return (
                        <div key={String(key)} className="flex items-center justify-between border-b border-border/30 py-1">
                          <span className="text-muted-foreground">{label}</span>
                          <span className="text-foreground">{text}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-muted/30 rounded-lg border border-dashed border-border/50">
                    <div className="text-center">
                      <Clock className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                      <p className="font-body text-sm text-muted-foreground">Business hours not provided</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Socials */}
              <div className="space-y-3">
                <hr className="my-6 border-border/40" />
                <h4 className="font-display text-lg text-foreground">Social Media</h4>
                {(stylistToRender.social_instagram || stylistToRender.social_facebook || stylistToRender.social_website || stylistToRender.social_whatsapp) ? (
                  <div className="flex items-center gap-4 text-muted-foreground">
                    {stylistToRender.social_instagram && (
                      <a aria-label="Instagram" href={`https://instagram.com/${stylistToRender.social_instagram}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
                        <Instagram className="h-5 w-5" />
                        <span className="ml-2 text-sm">{stylistToRender.social_instagram}</span>
                      </a>
                    )}
                    {stylistToRender.social_facebook && (
                      <a aria-label="Facebook" href={`https://facebook.com/${stylistToRender.social_facebook}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
                        <Facebook className="h-5 w-5" />
                        <span className="ml-2 text-sm">{stylistToRender.social_facebook}</span>
                      </a>
                    )}
                    {stylistToRender.social_website && (
                      <a aria-label="Website" href={stylistToRender.social_website.startsWith('http') ? stylistToRender.social_website : `https://${stylistToRender.social_website}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
                        <Globe className="h-5 w-5" />
                        <span className="ml-2 text-sm">{stylistToRender.social_website}</span>
                      </a>
                    )}
                    {/* WhatsApp hidden for privacy */}
                    {/* {stylistToRender.social_whatsapp && (
                      <a aria-label="WhatsApp" href={`https://wa.me/${cleanWhatsapp}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
                        <MessageSquare className="h-5 w-5" />
                        <span className="ml-2 text-sm">{stylistToRender.social_whatsapp}</span>
                      </a>
                    )} */}
                  </div>
                ) : (
                  <div className="p-4 bg-muted/30 rounded-lg border border-dashed border-border/50">
                    <div className="text-center">
                      <Globe className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                      <p className="font-body text-sm text-muted-foreground">No social media links provided</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Portfolio Gallery */}
        <section className="mt-12">
          <div className="text-left mb-8">
            <h2 className="font-display text-3xl text-foreground mb-2">See My Work</h2>
            <p className="font-body text-muted-foreground">
              {portfolioUrls.length > 0 
                ? `Browse through my portfolio of ${portfolioUrls.length} images`
                : "This stylist hasn\'t uploaded any portfolio images yet."
              }
            </p>
          </div>
          
          {portfolioUrls.length > 0 && (
            <PortfolioGallery 
              images={portfolioUrls.map((url, index) => ({
                url,
                alt: `Portfolio image ${index + 1} for ${stylistName}`
              }))}
              stylistName={stylistName}
            />
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}