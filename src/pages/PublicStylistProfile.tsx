import { logger } from '@/utils/logger';

import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { simpleDirectusApi } from "@/lib/simple-directus-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Star, MapPin, Instagram, Globe, Share2, Heart, Clock, Image as ImageIcon,
  Calendar, Award
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { StylistWithUser, Review, ReviewSummary } from '@/types/stylist';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { getDefaultTheme, getMapTypeId } from '@/lib/mapThemes';

const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const mapContainerStyle = {
  width: '100%',
  height: '400px',
  borderRadius: '12px'
};

const PublicStylistProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [stylist, setStylist] = useState<StylistWithUser | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary>({
    average: 0,
    count: 0,
    distribution: {}
  });

  const { isLoaded: isMapLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: API_KEY,
    libraries: LIBRARIES
  });

  useEffect(() => {
    const fetchStylist = async () => {
      if (!id) return;
      
      setIsLoading(true);
      try {
        logger.debug('🔍 Fetching stylist profile for ID:', id);
        
        // First try to get stylist by ID using simple API
        const stylistData = await simpleDirectusApi.getStylistById(id);
        
        if (!stylistData) {
          throw new Error("Stylist not found");
        }

        logger.debug('✅ Stylist data fetched:', stylistData);
        setStylist(stylistData as any);

        // Fetch services for this stylist
        const servicesData = await simpleDirectusApi.getServices(Number(id));
        logger.debug('✅ Services fetched:', servicesData);
        setServices(servicesData);

        // For now, set empty reviews - we can implement this later
        setReviews([]);
        setReviewSummary({
          average: 0,
          count: 0,
          distribution: {}
        });
      } catch (error) {
        logger.error("Error fetching stylist:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStylist();
  }, [id]);

  const handleBookAppointment = () => {
    // Navigate to booking page or open booking modal
    window.location.href = `/book/${id}`;
  };

  const handleToggleFavorite = () => {
    setIsFavorited(!isFavorited);
    // TODO: Implement favorite functionality
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `${stylist?.business_name} - Stylist Profile`,
        text: `Check out ${stylist?.business_name}'s profile on Strandly`,
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading stylist profile..." centered={false} />
      </div>
    );
  }

  if (!stylist) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Stylist Not Found</h1>
          <p className="text-muted-foreground">The stylist you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    const parts = name.split(" ");
    if (parts.length > 1) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative h-64 bg-gradient-to-r from-primary/20 to-primary/10">
        {stylist.cover_image && (
          <img
            src={stylist.cover_image}
            alt={`${stylist.business_name} cover`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-black/30" />
      </div>

      {/* Profile Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-32 relative z-10">
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Avatar and Basic Info */}
              <div className="flex-shrink-0">
                <Avatar className="h-32 w-32 border-4 border-background">
                  <AvatarImage src={stylist.profile.avatar} alt={stylist.business_name} />
                  <AvatarFallback>{getInitials(stylist.business_name)}</AvatarFallback>
              </Avatar>
              </div>

              <div className="flex-1">
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div>
                    <h1 className="text-3xl font-display text-foreground">{stylist.business_name}</h1>
                    <p className="text-muted-foreground mt-1">{stylist.headline || 'Professional Hair Stylist'}</p>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleShare}>
                      <Share2 className="w-4 h-4 mr-2" />
                      Share
                    </Button>
                    <Button
                      variant={isFavorited ? "default" : "outline"}
                      size="sm"
                      onClick={handleToggleFavorite}
                    >
                      <Heart className={`w-4 h-4 mr-2 ${isFavorited ? "fill-current" : ""}`} />
                      {isFavorited ? "Saved" : "Save"}
                    </Button>
                    <Button variant="hero" size="sm" onClick={handleBookAppointment}>
                      <Calendar className="w-4 h-4 mr-2" />
                      Book Now
                    </Button>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {(stylist.location_city || stylist.location_country) && (
                    <p className="flex items-center text-muted-foreground">
                      <MapPin className="w-4 h-4 mr-2" />
                      {(() => {
                        const getFlag = (c: string) => {
                          const map: Record<string, string> = {
                            'Germany': '🇩🇪', 'Deutschland': '🇩🇪', 'DE': '🇩🇪',
                            'Kenya': '🇰🇪', 'KE': '🇰🇪',
                            'Belgium': '🇧🇪', 'BE': '🇧🇪',
                            'United Kingdom': '🇬🇧', 'UK': '🇬🇧', 'GB': '🇬🇧',
                            'United States': '🇺🇸', 'US': '🇺🇸', 'USA': '🇺🇸',
                            'France': '🇫🇷', 'FR': '🇫🇷',
                            'Switzerland': '🇨🇭', 'CH': '🇨🇭',
                            'Austria': '🇦🇹', 'AT': '🇦🇹'
                          };
                          return map[c] || c.substring(0, 2).toUpperCase();
                        };
                        
                        if (stylist.location_city && stylist.location_country) {
                          return `${stylist.location_city}, ${getFlag(stylist.location_country)}`;
                        }
                        return stylist.location_city || getFlag(stylist.location_country || '');
                      })()}
                    </p>
                  )}
                  {/* Email hidden for privacy */}
                  {/* {stylist.profile.email && (
                    <p className="flex items-center text-muted-foreground">
                      <Mail className="w-4 h-4 mr-2" />
                      {stylist.profile.email}
                    </p>
                  )} */}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {stylist.is_verified && (
                    <Badge variant="default">Verified</Badge>
                  )}
                  {stylist.is_featured && (
                    <Badge variant="default">Featured</Badge>
                  )}
                  {stylist.is_online && (
                    <Badge variant="default">Online</Badge>
                  )}
                  <Badge variant="outline" className="flex items-center">
                    <Star className="w-4 h-4 mr-1 fill-yellow-400 stroke-yellow-400" />
                    {reviewSummary.average.toFixed(1)} ({reviewSummary.count} reviews)
                  </Badge>
                </div>
                </div>
              </div>
            </CardContent>
          </Card>

        {/* Tabs Section */}
        <Tabs defaultValue="about" className="mt-6">
          <TabsList className="bg-strandly-brown border border-strandly-brown">
            <TabsTrigger value="about" className="data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              About
            </TabsTrigger>
            <TabsTrigger value="services" className="data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              Services
            </TabsTrigger>
            <TabsTrigger value="gallery" className="data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              Gallery
            </TabsTrigger>
            <TabsTrigger value="reviews" className="data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              Reviews
            </TabsTrigger>
              </TabsList>

          <TabsContent value="about" className="mt-6 space-y-6">
            {/* Bio */}
            <Card className="bg-background border-strandly-brown/30 shadow-warm">
                  <CardHeader>
                <CardTitle>About {stylist.business_name}</CardTitle>
                  </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-wrap">{stylist.bio}</p>
              </CardContent>
            </Card>

            {/* Location Details - Hidden for privacy */}
            {/* <Card className="bg-background border-strandly-brown/30 shadow-warm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Contact Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {stylist.location_city && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">City</p>
                      <p className="text-sm font-medium">{stylist.location_city}</p>
                    </div>
                  )}
                  {stylist.location_postal_code && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Postleitzahl</p>
                      <p className="text-sm font-medium">{stylist.location_postal_code}</p>
                    </div>
                  )}
                </div>
                {stylist.location_country && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Country</p>
                    <p className="text-sm font-medium">{stylist.location_country}</p>
                  </div>
                )}

              </CardContent>
            </Card> */}

            {/* Map */}
            {stylist.location_latitude && stylist.location_longitude && (
              <Card className="bg-background border-strandly-brown/30 shadow-warm overflow-hidden">
                <CardHeader>
                  <CardTitle>Location</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {isMapLoaded ? (
                    <GoogleMap
                      mapContainerStyle={mapContainerStyle}
                      center={{
                        lat: stylist.location_latitude,
                        lng: stylist.location_longitude
                      }}
                      zoom={14}
                      mapTypeId={getMapTypeId(getDefaultTheme().mapTypeId)}
                      options={{
                        styles: getDefaultTheme().styles,
                        disableDefaultUI: false,
                        zoomControl: true,
                        mapTypeControl: false,
                        streetViewControl: false,
                        fullscreenControl: true,
                      }}
                    >
                      <Marker
                        position={{
                          lat: stylist.location_latitude,
                          lng: stylist.location_longitude
                        }}
                        icon={{
                          url: '/new-strandly-marker.svg',
                          scaledSize: new window.google.maps.Size(90, 90),
                          anchor: new window.google.maps.Point(45, 90)
                        }}
                      />
                    </GoogleMap>
                  ) : (
                    <div className="h-[400px] flex items-center justify-center bg-strandly-brown/5">
                      <LoadingSpinner size="lg" text="Loading map..." centered={false} />
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Specialties */}
            {stylist.specialties && stylist.specialties.length > 0 && (
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader>
                  <CardTitle>Specialties</CardTitle>
                </CardHeader>
                <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {stylist.specialties.map((specialty, index) => (
                      <Badge key={index} variant="outline">
                              {specialty}
                            </Badge>
                          ))}
                        </div>
                </CardContent>
              </Card>
            )}

            {/* Business Hours */}
            {stylist.availability && (
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader>
                  <CardTitle>Business Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(stylist.availability).map(([day, hours]) => {
                      // Type assertion: hours can be 'closed' string or object with time properties
                      const hoursValue = hours as any;
                      const isClosed = hoursValue === 'closed' || (typeof hoursValue === 'object' && hoursValue.closed);
                      let displayHours = 'Closed';
                      
                      if (typeof hoursValue === 'object' && !isClosed) {
                        // Handle both {open, close} and {start, end} formats
                        const startTime = hoursValue.open || hoursValue.start || '';
                        const endTime = hoursValue.close || hoursValue.end || '';
                        displayHours = `${startTime} - ${endTime}`;
                      }
                      
                      return (
                        <div key={day} className="flex items-center justify-between p-2 rounded-lg border border-strandly-brown/10">
                          <span className="font-medium capitalize">{day}</span>
                          <span className="text-muted-foreground">
                            {displayHours}
                          </span>
                        </div>
                      );
                    })}
                      </div>
                  </CardContent>
                </Card>
            )}

            {/* Social Links */}
            {(stylist.social_instagram || stylist.social_website) && (
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                  <CardHeader>
                  <CardTitle>Connect</CardTitle>
                  </CardHeader>
                  <CardContent>
                  <div className="space-y-4">
                    {stylist.social_instagram && (
                      <a
                        href={`https://instagram.com/${stylist.social_instagram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center text-muted-foreground hover:text-foreground"
                      >
                        <Instagram className="w-5 h-5 mr-2" />
                        {stylist.social_instagram}
                      </a>
                    )}
                    {stylist.social_website && (
                      <a
                        href={stylist.social_website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center text-muted-foreground hover:text-foreground"
                      >
                        <Globe className="w-5 h-5 mr-2" />
                        {stylist.social_website}
                      </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
            )}
              </TabsContent>

          <TabsContent value="services" className="mt-6">
            {/* Services Grid */}
            {services && services.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {services.map((service: any) => (
                  <Card key={service.id} className="bg-background border-strandly-brown/30 shadow-warm">
                    <CardHeader>
                      <CardTitle>{service.name}</CardTitle>
                      <CardDescription>{service.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold">€{service.price}</span>
                        <div className="flex items-center text-muted-foreground">
                          <Clock className="w-4 h-4 mr-1" />
                          {service.duration_minutes || service.duration} min
                        </div>
                      </div>
                    </CardContent>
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

          <TabsContent value="gallery" className="mt-6">
            {/* Portfolio Grid */}
            {stylist.portfolio && stylist.portfolio.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {stylist.portfolio.map((image, index) => (
                  <div key={index} className="aspect-square relative rounded-lg overflow-hidden">
                          <img
                            src={image.url}
                      alt={`Portfolio ${index + 1}`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardContent className="p-12 text-center">
                  <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No portfolio images available yet.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="reviews" className="mt-6">
            {/* Reviews Section */}
            <div className="space-y-6">
              {/* Review Summary */}
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-4xl font-bold">{reviewSummary.average.toFixed(1)}</div>
                      <div className="flex items-center justify-center mt-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.round(reviewSummary.average)
                                ? "fill-yellow-400 stroke-yellow-400"
                                : "stroke-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {reviewSummary.count} reviews
                      </div>
                    </div>
                    <div className="flex-1">
                      {/* Rating Distribution */}
                      <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map((rating) => (
                          <div key={rating} className="flex items-center gap-2">
                            <span className="w-4 text-sm text-muted-foreground">{rating}</span>
                            <div className="flex-1 h-2 bg-strandly-brown/10 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-strandly-brown"
                                style={{
                                  width: `${
                                    ((reviewSummary.distribution[rating] || 0) /
                                      reviewSummary.count) *
                                    100
                                  }%`,
                                }}
                              />
                            </div>
                            <span className="w-8 text-sm text-muted-foreground text-right">
                              {reviewSummary.distribution[rating] || 0}
                            </span>
                        </div>
                      ))}
                      </div>
                    </div>
                    </div>
                  </CardContent>
                </Card>

              {/* Review List */}
              <div className="space-y-4">
                {reviews.map((review) => (
                  <Card key={review.id} className="bg-background border-strandly-brown/30 shadow-warm">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={review.user.avatar} alt={review.user.first_name} />
                          <AvatarFallback>
                            {getInitials(`${review.user.first_name} ${review.user.last_name}`)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">
                              {review.user.first_name} {review.user.last_name}
                            </h4>
                            <div className="flex items-center">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < review.rating
                                      ? "fill-yellow-400 stroke-yellow-400"
                                      : "stroke-gray-300"
                                  }`}
                                />
                              ))}
                </div>
                </div>
                          <p className="mt-2 text-muted-foreground">{review.comment}</p>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {new Date(review.created_at).toLocaleDateString()}
                          </p>
                </div>
                </div>
            </CardContent>
          </Card>
                ))}
              </div>
        </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default PublicStylistProfile;