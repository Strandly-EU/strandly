import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { directusApi } from "@/lib/directus";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Star, MapPin, Phone, Mail, Instagram, Globe, Share2, Heart, Clock, Image as ImageIcon,
  Calendar, Scissors, Users
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: number; // in minutes
}

interface BusinessHour {
  day: string;
  isOpen: boolean;
  hours?: string;
}

interface GalleryImage {
  id: string;
  url: string;
  alt: string;
  caption?: string;
}

interface StylistData {
  id: string;
  businessName: string;
  address: string;
  phone: string;
  email: string;
  bio?: string;
  avatar?: string;
  rating: number;
  reviewCount: number;
  specialties: string[];
  experience?: string;
  achievements: string[];
  services: Service[];
  businessHours: BusinessHour[];
  gallery: GalleryImage[];
  social?: {
    instagram?: string;
    facebook?: string;
    website?: string;
  };
}

const PublicStylistProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [stylist, setStylist] = useState<StylistData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
    const fetchStylist = async () => {
      if (!id) return;
      
      setIsLoading(true);
      try {
        // Use the existing directusApi.fetchStylist function
        const stylistData = await directusApi.fetchStylist(id);
        
        if (!stylistData) {
          throw new Error("Stylist not found");
        }

        // Transform the data to match our interface
        const transformedStylist: StylistData = {
          id: stylistData.id.toString(),
          businessName: stylistData.profile?.first_name && stylistData.profile?.last_name 
            ? stylistData.profile.first_name + " " + stylistData.profile.last_name 
            : "Stylist " + stylistData.id, // Fallback to "Stylist ID"
          address: stylistData.location_address || "",
          phone: stylistData.profile?.phone || "",
          email: stylistData.profile?.email || "",
          bio: stylistData.bio || "",
          avatar: stylistData.profile?.avatar || stylistData.cover_image,
          rating: typeof stylistData.ratings === 'number' ? stylistData.ratings : (stylistData.ratings?.average || 0),
          reviewCount: stylistData.ratings?.count || 0,
          specialties: stylistData.skills?.map((skill: any) => skill.name) || [],
          experience: stylistData.bio || "",
          achievements: [],
          services: [], // TODO: Fetch services for this stylist
          businessHours: [], // TODO: Fetch business hours for this stylist
          gallery: stylistData.portfolio?.map((item: any, index: number) => ({
            id: item.id || index.toString(),
            url: item.url,
            alt: item.alt || "",
            caption: item.caption
          })) || [],
          social: {
            instagram: stylistData.social_instagram,
            facebook: stylistData.social_facebook,
            website: stylistData.social_website
          }
        };

        setStylist(transformedStylist);
      } catch (error) {
        console.error("Error fetching stylist:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStylist();
  }, [id]);

  const handleBookAppointment = () => {
    // Navigate to booking page or open booking modal
    console.log("Book appointment for stylist:", id);
  };

  const handleToggleFavorite = () => {
    setIsFavorited(!isFavorited);
    // TODO: Implement favorite functionality
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `${stylist?.businessName} - Stylist Profile`,
        text: `Check out ${stylist?.businessName}'s profile on Strandly`,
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
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Stylist Header Card */}
          <Card className="lg:col-span-3 shadow-lg">
            <CardContent className="p-6 flex flex-col md:flex-row items-center gap-6">
              <Avatar className="h-24 w-24 md:h-32 md:w-32 border-4 border-primary shadow-md">
                <AvatarImage src={stylist.avatar} alt={stylist.businessName} />
                <AvatarFallback className="text-4xl font-bold bg-primary text-primary-foreground">
                  {getInitials(stylist.businessName)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center md:text-left">
                <h1 className="text-3xl font-bold text-foreground mb-2">{stylist.businessName}</h1>
                <div className="flex items-center justify-center md:justify-start gap-2 mb-2 text-muted-foreground">
                  <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                  <span>{stylist.rating.toFixed(1)} ({stylist.reviewCount} reviews)</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2 text-muted-foreground mb-4">
                  <MapPin className="h-4 w-4" />
                  <span>{stylist.address}</span>
                </div>
                <div className="flex flex-wrap justify-center md:justify-start gap-3">
                  <Button onClick={handleBookAppointment} className="font-body">
                    <Calendar className="mr-2 h-4 w-4" /> Book Appointment
                  </Button>
                  <Button variant="outline" onClick={handleToggleFavorite} className="font-body">
                    {isFavorited ? <Heart className="mr-2 h-4 w-4 fill-red-500 text-red-500" /> : <Heart className="mr-2 h-4 w-4" />}
                    {isFavorited ? "Favorited" : "Add to Favorites"}
                  </Button>
                  <Button variant="outline" onClick={handleShare} className="font-body">
                    <Share2 className="mr-2 h-4 w-4" /> Share
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stylist Details Tabs */}
          <div className="lg:col-span-3">
            <Tabs defaultValue="about" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="about">About</TabsTrigger>
                <TabsTrigger value="services">Services</TabsTrigger>
                <TabsTrigger value="hours">Hours</TabsTrigger>
                <TabsTrigger value="gallery">Gallery</TabsTrigger>
              </TabsList>
              <TabsContent value="about" className="mt-4">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>About {stylist.businessName}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {stylist.bio && (
                      <div>
                        <h3 className="font-semibold mb-2">Bio</h3>
                        <p className="text-muted-foreground">{stylist.bio}</p>
                      </div>
                    )}
                    
                    {stylist.specialties.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-2">Specialties</h3>
                        <div className="flex flex-wrap gap-2">
                          {stylist.specialties.map((specialty, index) => (
                            <Badge key={`specialty-${index}`} variant="secondary">
                              {specialty}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {stylist.experience && (
                      <div>
                        <h3 className="font-semibold mb-2">Experience</h3>
                        <p className="text-muted-foreground">{stylist.experience}</p>
                      </div>
                    )}

                    {stylist.achievements.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-2">Achievements</h3>
                        <ul className="list-disc list-inside space-y-1">
                          {stylist.achievements.map((achievement, index) => (
                            <li key={`achievement-${index}`} className="text-muted-foreground">
                              {achievement}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="services" className="mt-4">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>Services & Pricing</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      {stylist.services.map((service, index) => (
                        <div key={service.id || `service-${index}`} className="flex justify-between items-center p-4 border rounded-lg">
                          <div>
                            <h3 className="font-semibold">{service.name}</h3>
                            <p className="text-sm text-muted-foreground">{service.description}</p>
                            <p className="text-sm text-muted-foreground">
                              Duration: {service.duration} minutes
                            </p>
                          </div>
                          <span className="font-bold text-lg">€{service.price.toFixed(2)}</span>
                        </div>
                      ))}
                      {stylist.services.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">No services listed yet.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="hours" className="mt-4">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>Business Hours</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {stylist.businessHours.map((day, index) => (
                        <div key={`hours-${index}`} className="flex justify-between items-center">
                          <span className="font-medium">{day.day}</span>
                          <span className={day.isOpen ? "text-foreground" : "text-muted-foreground"}>
                            {day.isOpen ? day.hours : "Closed"}
                          </span>
                        </div>
                      ))}
                      {stylist.businessHours.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">No business hours listed yet.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="gallery" className="mt-4">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>Portfolio Gallery</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {stylist.gallery.map((image, index) => (
                        <div key={image.id || `gallery-${index}`} className="aspect-square overflow-hidden rounded-lg">
                          <img
                            src={image.url}
                            alt={image.alt}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ))}
                      {stylist.gallery.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">No gallery images yet.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Contact & Socials */}
          <Card className="lg:col-span-1 shadow-lg">
            <CardHeader>
              <CardTitle>Contact & Socials</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {stylist.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-primary" />
                  <a href={`tel:${stylist.phone}`} className="text-foreground hover:underline">
                    {stylist.phone}
                  </a>
                </div>
              )}
              {stylist.email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-primary" />
                  <a href={`mailto:${stylist.email}`} className="text-foreground hover:underline">
                    {stylist.email}
                  </a>
                </div>
              )}
              {stylist.social?.instagram && (
                <div className="flex items-center gap-3">
                  <Instagram className="h-5 w-5 text-primary" />
                  <a href={stylist.social.instagram} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline">
                    Instagram
                  </a>
                </div>
              )}
              {stylist.social?.facebook && (
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-primary" />
                  <a href={stylist.social.facebook} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline">
                    Facebook
                  </a>
                </div>
              )}
              {stylist.social?.website && (
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-primary" />
                  <a href={stylist.social.website} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline">
                    Website
                  </a>
                </div>
              )}
              {(!stylist.phone && !stylist.email && !stylist.social?.instagram && !stylist.social?.facebook && !stylist.social?.website) && (
                <p className="text-muted-foreground">No contact information available.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PublicStylistProfile;

