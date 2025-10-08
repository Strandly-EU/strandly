import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { simpleDirectusApi } from "@/lib/simple-directus-api";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MapPin, Phone, Instagram, Globe, Star, Clock, Euro, Award, Loader2, Image as ImageIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PortfolioGallery from "@/components/portfolio/PortfolioGallery";
import { StylistLocationMap } from "@/components/search/StylistLocationMap";

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const getAssetURL = (id: string | undefined) => id ? `${DIRECTUS_URL}/assets/${id}` : undefined;

export default function StylistProfile() {
  const { id } = useParams<{ id: string }>();

  const { data: stylistData, isLoading: isLoadingStylist, isError: isErrorStylist, error: stylistError } = useQuery({
    queryKey: ['stylist', id],
    queryFn: () => simpleDirectusApi.getStylistById(id!),
    enabled: !!id,
  });

  const { data: services, isLoading: isLoadingServices } = useQuery({
    queryKey: ['stylistServices', id],
    queryFn: () => simpleDirectusApi.getServices(id!),
    enabled: !!id,
  });

  const { data: reviews, isLoading: isLoadingReviews } = useQuery({
    queryKey: ['stylistReviews', id],
    queryFn: () => simpleDirectusApi.getReviewsForStylist(id!),
    enabled: !!id,
  });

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

  if (isErrorStylist || !stylistData) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Header />
        <h1 className="text-4xl font-display text-red-500 mb-4">Stylist Not Found</h1>
        <p className="font-body text-muted-foreground">{stylistError?.message || "The requested stylist could not be found."}</p>
        <Footer />
      </div>
    );
  }

  const { stylist, profile } = stylistData;
  const stylistName = `${profile.first_name} ${profile.last_name}`;
  const stylistImage = getAssetURL(stylist.cover_image) || getAssetURL(profile.avatar);
  const portfolioUrls = stylist.portfolio?.map(p => getAssetURL(p.directus_files_id)).filter(Boolean) as string[] || [];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* --- Hero Card --- */}
            <Card className="bg-card rounded-2xl overflow-hidden border border-border/30">
              {stylistImage ? (
                <img src={stylistImage} alt={stylist.business_name || stylistName} className="w-full h-80 object-cover" />
              ) : (
                <div className="w-full h-80 flex items-center justify-center bg-muted/20"><ImageIcon className="h-12 w-12 text-muted-foreground"/></div>
              )}
              <div className="p-6">
                <h1 className="font-display text-4xl text-foreground">{stylist.business_name || stylistName}</h1>
                <p className="font-body text-lg text-muted-foreground mt-1">{stylist.headline}</p>
                <div className="flex items-center gap-4 mt-2">
                  {stylist.ratings && (
                    <div className="flex items-center gap-1">
                      <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                      <span className="font-body text-sm font-medium text-foreground">{stylist.ratings.toFixed(1)}</span>
                    </div>
                  )}
                  {stylist.location_address && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span className="font-body text-sm">{stylist.location_address}</span>
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* --- Bio & Specialities --- */}
            <Card className="bg-card rounded-2xl border border-border/30 p-6">
              <h2 className="font-display text-2xl text-foreground mb-4">About Me</h2>
              <p className="font-body text-muted-foreground whitespace-pre-line">{stylist.bio}</p>
              {stylist.specialities && stylist.specialities.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-display text-xl text-foreground mb-3">My Specialities</h3>
                  <div className="flex flex-wrap gap-2">
                    {stylist.specialities.map((spec, i) => <Badge key={i} variant="secondary">{spec}</Badge>)}
                  </div>
                </div>
              )}
            </Card>

            {/* --- Portfolio --- */}
            {portfolioUrls.length > 0 && (
              <Card className="bg-card rounded-2xl border border-border/30 p-6">
                <h2 className="font-display text-2xl text-foreground mb-4">Portfolio</h2>
                <PortfolioGallery images={portfolioUrls} stylistName={stylistName} />
              </Card>
            )}
          </div>

          {/* Right Column */}
          <aside className="lg:sticky top-8 space-y-8">
            {/* --- Contact & Booking --- */}
            <Card className="bg-card rounded-2xl border border-border/30 p-6">
              <h2 className="font-display text-2xl text-foreground mb-4">Contact & Booking</h2>
              <Button className="w-full"><a href={`mailto:${profile.email}`}>Book Appointment</a></Button>
              <div className="space-y-3 mt-4">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Phone className="h-4 w-4"/>
                  <span className="font-body text-sm">{profile.phone_number || "Not provided"}</span>
                </div>
                {stylist.social_instagram && (
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Instagram className="h-4 w-4"/>
                    <a href={`https://instagram.com/${stylist.social_instagram}`} target="_blank" rel="noopener noreferrer" className="font-body text-sm hover:text-foreground">{stylist.social_instagram}</a>
                  </div>
                )}
                {stylist.social_website && (
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Globe className="h-4 w-4"/>
                    <a href={stylist.social_website} target="_blank" rel="noopener noreferrer" className="font-body text-sm hover:text-foreground">{stylist.social_website}</a>
                  </div>
                )}
              </div>
            </Card>

            {/* --- Services List --- */}
            <Card className="bg-card rounded-2xl border border-border/30 p-6">
              <h2 className="font-display text-2xl text-foreground mb-4">Services</h2>
              {isLoadingServices ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground"/> : (
                <ul className="space-y-3">
                  {services?.map(service => (
                    <li key={service.id} className="flex justify-between items-center font-body text-sm">
                      <span className="text-foreground">{service.name}</span>
                      <span className="text-muted-foreground">€{service.price}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* --- Reviews --- */}
            <Card className="bg-card rounded-2xl border border-border/30 p-6">
              <h2 className="font-display text-2xl text-foreground mb-4">Reviews</h2>
              {isLoadingReviews ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground"/> : (
                <div className="space-y-4">
                  {reviews?.map(review => (
                    <div key={review.id} className="border-b border-border/30 pb-3 last:border-b-0">
                      <div className="flex items-center gap-1 mb-1">
                        {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/20'}`}/>)}
                      </div>
                      <p className="font-body text-sm text-muted-foreground italic">"{review.comment}"</p>
                      <p className="font-body text-xs text-right text-foreground mt-1">- {review.customer_name || "Anonymous"}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}