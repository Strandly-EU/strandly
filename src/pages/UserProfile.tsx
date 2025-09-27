import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/FinalAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { directus } from "@/lib/directus-client";
import { readItems } from "@directus/sdk";
import {
  Star,
  MapPin,
  Calendar,
  Clock,
  Scissors,
  Users,
  Heart,
  Share2,
  Edit3,
  Camera,
  Upload,
  Instagram,
  Globe,
  Phone,
  Mail,
  Award,
  CheckCircle
} from "lucide-react";

interface Review {
  id: string;
  clientName: string;
  clientAvatar?: string;
  rating: number;
  comment: string;
  date: string;
  service: string;
}

interface Service {
  id: string;
  name: string;
  price: number;
  duration: number;
  description: string;
  category: string;
}

const mockReviews: Review[] = [
  {
    id: "1",
    clientName: "Sarah Adebayo",
    clientAvatar: "/placeholder-avatar.jpg",
    rating: 5,
    comment: "Amazing work! The braiding was perfect and lasted for months. Collins is incredibly skilled and professional.",
    date: "2024-01-10",
    service: "Box Braids"
  },
  {
    id: "2",
    clientName: "Amara Okoye",
    clientAvatar: "/placeholder-avatar.jpg",
    rating: 5,
    comment: "Collins did an excellent job with my wig installation. The result was natural and beautiful. Highly recommended!",
    date: "2024-01-05",
    service: "Wig Installation"
  },
  {
    id: "3",
    clientName: "Zara Johnson",
    clientAvatar: "/placeholder-avatar.jpg",
    rating: 4,
    comment: "Great service and very professional. The cornrows were exactly what I wanted.",
    date: "2023-12-28",
    service: "Cornrows"
  }
];

const mockServices: Service[] = [
  {
    id: "1",
    name: "Box Braids",
    price: 120,
    duration: 180,
    description: "Professional box braids installation with natural hair care",
    category: "Braiding"
  },
  {
    id: "2",
    name: "Wig Installation",
    price: 150,
    duration: 120,
    description: "Professional wig fitting and styling for natural-looking results",
    category: "Wig Services"
  },
  {
    id: "3",
    name: "Cornrows",
    price: 80,
    duration: 90,
    description: "Traditional cornrow braiding with modern techniques",
    category: "Braiding"
  },
  {
    id: "4",
    name: "Hair Coloring",
    price: 100,
    duration: 150,
    description: "Safe color treatments designed specifically for Afro hair",
    category: "Coloring"
  }
];

export default function UserProfile() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [isFollowing, setIsFollowing] = useState(false);

  const isStylist = user?.userType === 'stylist';

  // Fetch user profile data from Directus
  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ['user-profile', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return null;
      
      const profiles = await directus.request(readItems('profiles', {
        filter: { user_id: { _eq: parseInt(user.directusId) } },
        fields: ['*', 'user_id.*']
      }));
      
      return profiles[0] || null;
    },
    enabled: !!user?.directusId
  });

  // Fetch user's appointments/bookings
  const { data: bookingsData, isLoading: bookingsLoading } = useQuery({
    queryKey: ['user-bookings', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const appointments = await directus.request(readItems('appointments', {
        filter: { 
          _or: [
            { customer_id: { _eq: parseInt(user.directusId) } },
            { stylist_id: { _eq: parseInt(user.directusId) } }
          ]
        },
        fields: ['*', 'customer_id.*', 'stylist_id.*'],
        sort: ['-appointment_date']
      }));
      
      return appointments || [];
    },
    enabled: !!user?.directusId
  });

  // Fetch user's services (for stylists)
  const { data: servicesData, isLoading: servicesLoading } = useQuery({
    queryKey: ['user-services', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId || user.userType !== 'stylist') return [];
      
      const services = await directus.request(readItems('services', {
        fields: ['*'],
        filter: { is_active: { _eq: true } }
      }));
      
      return services || [];
    },
    enabled: !!user?.directusId && user.userType === 'stylist'
  });

  // Calculate statistics from real data
  const totalBookings = bookingsData?.length || 0;
  const averageRating = 4.8; // This would come from reviews data
  const totalReviews = mockReviews.length; // This would come from reviews collection
  const yearsExperience = 5; // This would come from profile data

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const renderStars = (rating: number) => {
    return [...Array(5)].map((_, i) => (
      <Star 
        key={i} 
        className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
      />
    ));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 py-8 sm:py-12 md:py-16 lg:py-20">
        {/* Profile Header */}
        <Card className="border-[#6B3F1D]/30 shadow-soft mb-8">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
              {/* Profile Picture and Basic Info */}
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="relative">
                  <Avatar className="h-24 w-24 sm:h-32 sm:w-32 ring-4 ring-[#6B3F1D]/20">
                    <AvatarImage src={user?.avatar} alt={`${user?.firstName} ${user?.lastName}`} />
                    <AvatarFallback className="text-2xl font-semibold bg-[#6B3F1D] text-white">
                      {getInitials(user?.firstName || "", user?.lastName || "")}
                    </AvatarFallback>
                  </Avatar>
                  <Button 
                    size="sm" 
                    className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full bg-[#6B3F1D] hover:bg-[#6B3F1D]/90"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-foreground">
                      {user?.firstName} {user?.lastName}
                    </h1>
                    <div className="flex items-center gap-2 mt-2">
                      <Scissors className="h-5 w-5 text-[#6B3F1D]" />
                      <span className="text-lg font-medium text-foreground font-body capitalize">
                        {user?.userType}
                      </span>
                      <Badge className="bg-green-100 text-green-800 border-green-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-sm text-foreground/70 font-body">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      <span>Berlin, Germany</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      <span>{yearsExperience} years experience</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>{totalBookings} bookings</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {renderStars(Math.floor(averageRating))}
                      </div>
                      <span className="text-lg font-semibold text-foreground font-body">
                        {averageRating}
                      </span>
                      <span className="text-sm text-foreground/60 font-body">
                        ({totalReviews} reviews)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 lg:flex-col">
                <Button 
                  variant="outline" 
                  className="font-body flex-1 sm:flex-none"
                  onClick={() => setIsFollowing(!isFollowing)}
                >
                  <Heart className={`h-4 w-4 mr-2 ${isFollowing ? 'text-red-500 fill-current' : ''}`} />
                  {isFollowing ? 'Following' : 'Follow'}
                </Button>
                <Button 
                  variant="outline" 
                  className="font-body flex-1 sm:flex-none"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
                <Button 
                  className="font-body flex-1 sm:flex-none"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Now
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 mb-8">
            <TabsTrigger value="overview" className="font-body">
              Overview
            </TabsTrigger>
            <TabsTrigger value="services" className="font-body">
              Services
            </TabsTrigger>
            <TabsTrigger value="reviews" className="font-body">
              Reviews
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* About Section */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="border-[#6B3F1D]/30 shadow-soft">
                  <CardHeader>
                    <CardTitle className="text-xl font-display font-semibold text-foreground">
                      About
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-foreground/80 font-body leading-relaxed">
                      Passionate Afro hair specialist with over {yearsExperience} years of experience in creating 
                      beautiful, protective styles. I specialize in braiding, wig installation, and natural hair care, 
                      helping clients embrace and celebrate their natural beauty.
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-[#6B3F1D]/30 shadow-soft">
                  <CardHeader>
                    <CardTitle className="text-xl font-display font-semibold text-foreground">
                      Specialties
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {['Box Braids', 'Wig Installation', 'Cornrows', 'Natural Hair Care', 'Hair Coloring'].map((specialty) => (
                        <Badge key={specialty} variant="outline" className="font-body">
                          {specialty}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Stats and Contact */}
              <div className="space-y-6">
                <Card className="border-[#6B3F1D]/30 shadow-soft">
                  <CardHeader>
                    <CardTitle className="text-lg font-display font-semibold text-foreground">
                      Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-foreground/70 font-body">Rating</span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          {renderStars(Math.floor(averageRating))}
                        </div>
                        <span className="font-semibold text-foreground font-body">{averageRating}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-foreground/70 font-body">Reviews</span>
                      <span className="font-semibold text-foreground font-body">{totalReviews}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-foreground/70 font-body">Bookings</span>
                      <span className="font-semibold text-foreground font-body">{totalBookings}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-foreground/70 font-body">Experience</span>
                      <span className="font-semibold text-foreground font-body">{yearsExperience} years</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-[#6B3F1D]/30 shadow-soft">
                  <CardHeader>
                    <CardTitle className="text-lg font-display font-semibold text-foreground">
                      Contact
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-foreground/60" />
                      <span className="text-sm text-foreground font-body">{user?.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-foreground/60" />
                      <span className="text-sm text-foreground font-body">+49 123 456 789</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-foreground/60" />
                      <span className="text-sm text-foreground font-body">Berlin, Germany</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Instagram className="h-4 w-4 text-foreground/60" />
                      <span className="text-sm text-foreground font-body">@collins_hairstylist</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Services Tab */}
          <TabsContent value="services" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {mockServices.map((service) => (
                <Card key={service.id} className="border-[#6B3F1D]/30 shadow-soft">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg font-display font-semibold text-foreground">
                          {service.name}
                        </CardTitle>
                        <CardDescription className="font-body text-foreground/70">
                          {service.category}
                        </CardDescription>
                      </div>
                      <Badge className="bg-[#6B3F1D] text-white">
                        €{service.price}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-foreground/80 font-body mb-4">
                      {service.description}
                    </p>
                    <div className="flex items-center justify-between text-sm text-foreground/60 font-body">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span>{service.duration} min</span>
                      </div>
                      <Button size="sm" className="font-body">
                        Book Now
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews" className="space-y-6">
            <div className="space-y-6">
              {mockReviews.map((review) => (
                <Card key={review.id} className="border-[#6B3F1D]/30 shadow-soft">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={review.clientAvatar} alt={review.clientName} />
                        <AvatarFallback className="bg-[#6B3F1D] text-white">
                          {review.clientName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-foreground font-body">
                            {review.clientName}
                          </h4>
                          <div className="flex items-center gap-1">
                            {renderStars(review.rating)}
                          </div>
                          <span className="text-sm text-foreground/60 font-body">
                            {new Date(review.date).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/80 font-body mb-2">
                          {review.comment}
                        </p>
                        <Badge variant="outline" className="text-xs">
                          {review.service}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
