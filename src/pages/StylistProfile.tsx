import { useParams } from "react-router-dom";
import { usePwaStylistWithProfile, usePwaServices, usePwaReviews, usePwaSkills } from "@/hooks/use-directus";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Phone, Instagram, Facebook, Globe, MessageSquare, Star, Clock, Euro, Tag, Award, ThumbsUp, Loader2, Image as ImageIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toAssetUrl } from "@/lib/directus";
import BookingButton from "@/components/booking/BookingButton";
import { Service } from "@/components/booking/BookingModal";
import PortfolioGallery from "@/components/portfolio/PortfolioGallery";

// No placeholder data: rely strictly on API responses

export default function StylistProfile() {
  const { id } = useParams<{ id: string }>();
  const { data: stylist, isLoading: isLoadingStylist, isError: isErrorStylist, error: stylistError } = usePwaStylistWithProfile(id || '');
  const { data: services, isLoading: isLoadingServices } = usePwaServices(id || '');
  const { data: reviews, isLoading: isLoadingReviews } = usePwaReviews(id || '');

  const skillIds = stylist?.skills;
  const { data: skills } = usePwaSkills(skillIds);

  // Convert API services to Service interface format
  const convertToServices = (apiServices: any[]): Service[] => {
    return apiServices.map(service => ({
      id: String(service.id),
      name: service.name,
      price: service.price || 0,
      duration: service.duration_minutes || 60,
      description: service.description
    }));
  };

  const stylistServices = services ? convertToServices(services) : [];

  if (isLoadingStylist) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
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

  if (isErrorStylist || !stylist) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Header />
        <h1 className="text-4xl font-display text-red-500 mb-4">Error</h1>
        <p className="font-body text-muted-foreground">Failed to load stylist profile: {stylistError?.message}</p>
        <Footer />
      </div>
    );
  }

  // Use only API data
  const stylistName = stylist?.profile ? [stylist.profile.first_name, stylist.profile.last_name].filter(Boolean).join(' ') : undefined;
  const stylistLocation = [stylist?.location_address, stylist?.location_city, stylist?.location_country].filter(Boolean).join(', ');
  const stylistRating = typeof (stylist as any)?.ratings === 'number' ? (stylist as any).ratings : undefined;
  const stylistImage = toAssetUrl(stylist?.profile?.avatar) || toAssetUrl(stylist?.cover_image);
  const hasCoords = Boolean(stylist?.location_latitude && stylist?.location_longitude);

  // Contact preferred link: WhatsApp > booking_url > website > Instagram
  const cleanWhatsapp = (stylist.social_whatsapp || '').replace(/\D/g, '');
  const bestContactHref = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}`
    : (stylist.booking_url || (stylist.social_website ? (stylist.social_website.startsWith('http') ? stylist.social_website : `https://${stylist.social_website}`) : undefined) || (stylist.social_instagram ? `https://instagram.com/${stylist.social_instagram}` : undefined));

  // Availability rendering
  const days: Array<{ key: keyof NonNullable<typeof stylist.availability>; label: string }> = [
    { key: 'monday', label: 'Mon' },
    { key: 'tuesday', label: 'Tue' },
    { key: 'wednesday', label: 'Wed' },
    { key: 'thursday', label: 'Thu' },
    { key: 'friday', label: 'Fri' },
    { key: 'saturday', label: 'Sat' },
    { key: 'sunday', label: 'Sun' },
  ];

  const portfolioIds: string[] = Array.isArray(stylist.portfolio)
    ? (stylist.portfolio as any[])
        .map((p) => (typeof p === 'string' ? p : (p?.directus_files_id || p?.id || p?.file)))
        .filter(Boolean)
    : [];
  const portfolioUrls = portfolioIds.map((fid) => toAssetUrl(fid)).filter(Boolean) as string[];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: hero + services stacked */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card rounded-2xl overflow-hidden border border-border/30">
              {stylistImage ? (
                <img src={stylistImage} alt={stylistName || 'Stylist'} className="w-full h-72 sm:h-96 object-cover" />
              ) : (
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
                {stylistLocation && (
                  <div className="flex items-center gap-2 text-muted-foreground font-body">
                    <MapPin className="h-4 w-4" />
                    {stylistLocation}
                  </div>
                )}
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
                      <Badge key={service.id} variant="outline" className="font-body text-xs">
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
                          {services.map((service) => (
                        <Card key={service.id} className="p-6 hover:shadow-lg transition-shadow">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex-1 space-y-3">
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="font-display text-xl text-foreground mb-2">{service.name}</h3>
                                  {service.price_is_from && (
                                    <Badge variant="secondary" className="mb-2 font-body">
                                      <Tag className="h-3 w-3 mr-1" />
                                      From {service.price}
                                    </Badge>
                                  )}
                                </div>
                                {service.requires_confirmation && (
                                  <Badge variant="default" className="bg-amber-600 text-white font-body">
                                    <ThumbsUp className="h-3 w-3 mr-1" />
                                    Confirmation Required
                                  </Badge>
                                )}
                              </div>
                              
                              {service.description && (
                                <p className="font-body text-muted-foreground leading-relaxed">
                                  {service.description}
                                </p>
                              )}
                              
                              {service.buffer_time_after && (
                                <div className="flex items-center gap-2 text-muted-foreground font-body text-sm">
                                  <Clock className="h-3 w-3" />
                                  {service.buffer_time_after} min buffer time
                                </div>
                              )}
                            </div>
                            
                            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
                              <div className="text-right">
                                <div className="flex items-center gap-1 mb-1">
                                  <Euro className="h-4 w-4 text-cocoa-brown" />
                                  <span className="font-display text-2xl text-foreground">
                                    {service.price}
                                  </span>
                                </div>
                                {service.duration_minutes && (
                                  <div className="flex items-center gap-1 text-muted-foreground font-body text-sm">
                                    <Clock className="h-3 w-3" />
                                    {Math.floor(service.duration_minutes / 60)}h {service.duration_minutes % 60}m
                                  </div>
                                )}
                                {service.requires_confirmation && (
                                  <div className="text-xs text-amber-600 font-body mt-1">
                                    Requires confirmation
                                  </div>
                                )}
                              </div>
                              <BookingButton
                                stylist={{
                                  id: String(stylist.id),
                                  name: stylistName,
                                  services: stylistServices
                                }}
                                variant="outline"
                                size="md"
                                showIcon={false}
                              />
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-display text-lg text-muted-foreground mb-2">No Services Listed</h3>
                      <p className="font-body text-muted-foreground">
                        This stylist hasn't added their services yet. Check back later!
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
                      {reviews.map((review) => (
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
                                  <Badge variant="default" className="bg-cocoa-brown text-white font-body text-xs">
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
                                  <Badge variant="outline" className="font-body text-xs">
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
                        Be the first to leave a review for this stylist!
                      </p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </section>
          </div>
          <aside className="space-y-6">
            <div className="bg-card rounded-2xl border border-border/30 p-6">
              {/* Map */}
              <div className="rounded-xl overflow-hidden mb-3">
                {hasCoords ? (
                  <div className="w-full h-48 bg-gradient-to-br from-warm-white to-warm-beige flex items-center justify-center text-muted-foreground">
                    <span className="font-body text-sm">Map preview</span>
                  </div>
                ) : (
                  <div className="w-full h-48 bg-gradient-to-br from-warm-white to-warm-beige flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/50 rounded-xl">
                    <MapPin className="h-6 w-6 text-cocoa-brown mb-2" />
                    <span className="font-display text-sm text-foreground">Location Coming Soon</span>
                    <span className="font-body text-xs text-muted-foreground">This stylist hasn't shared map coordinates yet.</span>
                  </div>
                )}
              </div>
              {stylistLocation && (
                <div className="flex items-start gap-2 font-body text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-0.5" />
                  <div>{stylistLocation}</div>
                </div>
              )}

              <hr className="my-6 border-border/40" />

              {/* Contact & Hours */}
              <h3 className="font-display text-xl text-foreground mb-3">Contact & Business Hours</h3>
              
              {/* Contact Button */}
              {bestContactHref ? (
                <a href={bestContactHref} target="_blank" rel="noreferrer">
                  <Button className="w-full mb-4" size="lg">
                    <Phone className="h-4 w-4 mr-2" />
                    Contact Stylist
                  </Button>
                </a>
              ) : (
                <div className="w-full mb-4 p-4 bg-muted/30 rounded-lg border border-dashed border-border/50">
                  <div className="text-center">
                    <Phone className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                    <p className="font-body text-sm text-muted-foreground">Contact information coming soon</p>
                  </div>
                </div>
              )}

              {/* Business Hours */}
              <div className="space-y-3">
                <h4 className="font-display text-lg text-foreground">Business Hours</h4>
                {stylist.availability ? (
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 font-body text-sm">
                    {days.map(({ key, label }) => {
                      const value = stylist.availability?.[key];
                      const text = value === 'closed' ? 'Closed' : (value ? `${(value as any).start} – ${(value as any).end}` : '—');
                      return (
                        <div key={key} className="flex items-center justify-between border-b border-border/30 py-1">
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
                      <p className="font-body text-sm text-muted-foreground">Business hours not available</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Socials */}
              <div className="space-y-3">
                <h4 className="font-display text-lg text-foreground">Social Media</h4>
                {(stylist.social_instagram || stylist.social_facebook || stylist.social_website || stylist.social_whatsapp) ? (
                  <div className="flex items-center gap-4 text-muted-foreground">
                    {stylist.social_instagram && (
                      <a aria-label="Instagram" href={`https://instagram.com/${stylist.social_instagram}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors"><Instagram className="h-5 w-5" /></a>
                    )}
                    {stylist.social_facebook && (
                      <a aria-label="Facebook" href={`https://facebook.com/${stylist.social_facebook}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors"><Facebook className="h-5 w-5" /></a>
                    )}
                    {stylist.social_website && (
                      <a aria-label="Website" href={stylist.social_website.startsWith('http') ? stylist.social_website : `https://${stylist.social_website}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors"><Globe className="h-5 w-5" /></a>
                    )}
                    {stylist.social_whatsapp && (
                      <a aria-label="WhatsApp" href={`https://wa.me/${cleanWhatsapp}`} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors"><MessageSquare className="h-5 w-5" /></a>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-muted/30 rounded-lg border border-dashed border-border/50">
                    <div className="text-center">
                      <Globe className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                      <p className="font-body text-sm text-muted-foreground">Social media links coming soon</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Portfolio Gallery */}
        <section className="mt-12">
          <div className="text-center mb-8">
            <h2 className="font-display text-3xl text-foreground mb-2">See My Work</h2>
            <p className="font-body text-muted-foreground">
              {portfolioUrls.length > 0 
                ? `Browse through ${portfolioUrls.length} portfolio images showcasing my work`
                : "Portfolio images coming soon"
              }
            </p>
          </div>
          
          <PortfolioGallery 
            images={portfolioUrls}
            stylistName={stylistName}
          />
        </section>
      </main>
      <Footer />
    </div>
  );
}


