import { useState, useEffect, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Edit, Star, Heart, MapPin, Calendar, Save, X } from "lucide-react";
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';
import { Link } from 'react-router-dom';
import { UserTypeBanner } from '@/components/ui/UserTypeBanner';

import { getDirectusAssetUrl } from '@/lib/directus-blog';

const ClientSidebar = () => {
  const { user } = useUnifiedAuth();
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    bio: '',
    gender: '',
    location: ''
  });

  // Fetch client profile data
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      
      try {
        setIsLoading(true);
        // TODO: Implement client profile API call
        // For now, use user data as fallback
        setProfile({
          first_name: user.firstName || '',
          last_name: user.lastName || '',
          email: user.email || '',
          phone_number: user.phone_number|| '',
          bio: '',
          gender: '',
          location: ''
        });
      } catch (error) {
        console.error('Failed to fetch client profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleEdit = () => {
    if (profile) {
      setFormData({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        email: profile.email || user?.email || '',
        phone_number: profile.phone_number || '',
        bio: profile.bio || '',
        gender: profile.gender || '',
        location: profile.location || ''
      });
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!profile || !user) return;
    
    try {
      setIsSaving(true);
      // TODO: Implement update API call
      console.log('Saving client profile data:', formData);
      // For now, just close editing
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save client profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <Card className="bg-[#d9b994] border-[#6B3F1D]/20 shadow-elegant rounded-2xl p-6 md:p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-foreground/20 rounded mb-4"></div>
          <div className="h-32 bg-foreground/20 rounded mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-foreground/20 rounded"></div>
            <div className="h-4 bg-foreground/20 rounded"></div>
            <div className="h-4 bg-foreground/20 rounded"></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="bg-[#d9b994] border-[#6B3F1D]/20 shadow-elegant rounded-2xl p-6 md:p-8">
      <div className="flex justify-end mb-4">
        {isEditing ? (
          <div className="flex gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-green-600 hover:text-green-700"
              onClick={handleSave}
              disabled={isSaving}
            >
              <Save className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-red-600 hover:text-red-700"
              onClick={handleCancel}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon" className="text-foreground/70 hover:text-foreground" onClick={handleEdit}>
            <Edit className="h-5 w-5" />
          </Button>
        )}
      </div>
      <div className="flex flex-col items-center text-center">
        <div className="relative">
          <Avatar className="w-28 h-28 md:w-32 md:h-32 border-4 border-white/50 shadow-lg mb-4">
            <AvatarImage 
              src={profile?.profile_picture ? getDirectusAssetUrl(profile.profile_picture) : user?.avatar} 
              alt={profile?.first_name || user?.firstName} 
            />
            <AvatarFallback className="text-4xl bg-[#e7cfb1] text-foreground">
              {(profile?.first_name || user?.firstName)?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-2 -right-2 bg-[#6B3F1D] rounded-full p-1">
            <Edit className="h-3 w-3 text-white" />
          </div>
        </div>
        <h1 className="font-display text-3xl md:text-4xl text-foreground mb-1">
          {profile?.first_name || user?.firstName} {profile?.last_name || user?.lastName}
        </h1>
        <div className="text-left w-full mt-6 space-y-3">
          {isEditing ? (
            <>
              <div>
                <Label htmlFor="first_name" className="text-foreground/80 text-sm font-medium">First Name</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="last_name" className="text-foreground/80 text-sm font-medium">Last Name</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="email" className="text-foreground/80 text-sm font-medium">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="phone_number" className="text-foreground/80 text-sm font-medium">Phone Number</Label>
                <Input
                  id="phone_number"
                  value={formData.phone_number}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="gender" className="text-foreground/80 text-sm font-medium">Gender</Label>
                <Select value={formData.gender} onValueChange={(value) => setFormData(prev => ({ ...prev, gender: value }))}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="location" className="text-foreground/80 text-sm font-medium">Location</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="bio" className="text-foreground/80 text-sm font-medium">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-foreground/80 text-sm font-medium">First Name</p>
                <p className="text-foreground text-sm">{profile?.first_name || user?.firstName}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Last Name</p>
                <p className="text-foreground text-sm">{profile?.last_name || user?.lastName}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Email</p>
                <p className="text-foreground text-sm">{profile?.email || user?.email}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Phone Number</p>
                <p className="text-foreground text-sm">{profile?.phone_number || user?.phone_number || "Not provided"}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Gender</p>
                <p className="text-foreground text-sm">{profile?.gender || "Not specified"}</p>
              </div>
              {profile?.location && (
                <div>
                  <p className="text-foreground/80 text-sm font-medium">Location</p>
                  <p className="text-foreground text-sm">{profile.location}</p>
                </div>
              )}
              {profile?.bio && (
                <div>
                  <p className="text-foreground/80 text-sm font-medium">Bio</p>
                  <p className="text-foreground text-sm">{profile.bio}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
};

const StylistCard = ({ name, specialty, location, rating, price, image, topRated }: { name: string, specialty: string, location: string, rating: number, price: number, image: string, topRated?: boolean }) => (
  <Card className="bg-white/60 rounded-2xl overflow-hidden shadow-soft hover:shadow-elegant transition-shadow duration-300 group">
    <div className="relative">
      <img src={image} alt={name} className="w-full h-48 object-cover" />
      <div className="absolute top-3 right-3 bg-white/80 backdrop-blur-sm rounded-full p-2 cursor-pointer">
        <Heart className="h-5 w-5 text-destructive/70 group-hover:text-destructive group-hover:fill-destructive transition-colors" />
      </div>
      {topRated && (
        <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
          Top Rated
        </div>
      )}
    </div>
    <CardContent className="p-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-display text-xl text-foreground">{name}</h3>
          <p className="text-sm text-foreground/80">{specialty}</p>
        </div>
        <div className="flex items-center gap-1 text-sm text-foreground">
          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
          <span>{rating.toFixed(1)}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm text-foreground/80 mt-2">
        <MapPin className="h-4 w-4" />
        <span>{location}</span>
      </div>
      <div className="flex justify-between items-center mt-4">
        <p className="text-sm text-foreground/80">From <span className="font-bold text-foreground">€{price}</span></p>
        <Button variant="default" size="sm" className="rounded-full">Book Now</Button>
      </div>
    </CardContent>
  </Card>
);

const FavoritesTab = () => {
  const [favoriteStylists, setFavoriteStylists] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchFavoriteStylists = async () => {
      try {
        // TODO: Implement actual favorites API call
        // For now, show empty state
        setFavoriteStylists([]);
      } catch (error) {
        console.error('Failed to fetch favorite stylists:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFavoriteStylists();
  }, []);

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Loading favorites...</p>
      </div>
    );
  }

  if (favoriteStylists.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No favorite stylists yet.</p>
        <p className="text-sm text-muted-foreground mt-2">Browse stylists and add them to your favorites!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {favoriteStylists.map((stylist) => (
        <StylistCard
          key={stylist.id}
          name={stylist.name}
          specialty={stylist.specialty}
          location={stylist.location}
          rating={stylist.rating}
          price={stylist.price}
          image={stylist.image}
          topRated={stylist.topRated}
        />
      ))}
    </div>
  );
};

const AppointmentsTab = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Fetch appointments data
  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        setIsLoading(true);
        // TODO: Implement appointments API call
        setAppointments([]);
      } catch (error) {
        console.error('Failed to fetch appointments:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAppointments();
  }, []);
  
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-foreground/20 rounded mb-4"></div>
          <div className="h-32 bg-foreground/20 rounded mb-6"></div>
          <div className="h-8 bg-foreground/20 rounded mb-4"></div>
          <div className="space-y-4">
            <div className="h-24 bg-foreground/20 rounded"></div>
            <div className="h-24 bg-foreground/20 rounded"></div>
          </div>
        </div>
      </div>
    );
  }


  const upcomingAppointments = appointments?.filter(apt => 
    new Date(apt.appointment_date) > new Date() && apt.status === 'confirmed'
  ) || [];
  
  const previousAppointments = appointments?.filter(apt => 
    new Date(apt.appointment_date) <= new Date() || apt.status === 'completed'
  ) || [];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-2xl text-foreground mb-4">Upcoming</h3>
        {upcomingAppointments.length > 0 ? (
          <div className="space-y-4">
            {upcomingAppointments.map((appointment) => (
              <Card key={appointment.id} className="bg-white/60 rounded-2xl overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-20 h-20 bg-[#6B3F1D]/10 rounded-lg flex items-center justify-center">
                      <Calendar className="h-8 w-8 text-[#6B3F1D]" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-display text-lg text-foreground">
                        {appointment.stylist_id?.business_name || 'Stylist'}
                      </h4>
                      <p className="text-foreground/80 text-sm">
                        {new Date(appointment.appointment_date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })} at {appointment.appointment_time}
                      </p>
                      <p className="text-foreground/80 text-sm">
                        €{appointment.total_amount} • {appointment.services?.length || 0} service(s)
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm">Reschedule</Button>
                        <Button variant="outline" size="sm" className="text-red-600">Cancel</Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-white/60 rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="bg-[#6B3F1D]/10 rounded-full p-3">
                  <Calendar className="h-6 w-6 text-[#6B3F1D]" />
                </div>
                <div>
                  <p className="text-foreground font-medium">No upcoming appointments</p>
                  <p className="text-foreground/80 text-sm">Your upcoming appointments will appear here once you book.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      
      <div>
        <h3 className="font-display text-2xl text-foreground mb-4">Previous</h3>
        {previousAppointments.length > 0 ? (
          <div className="space-y-4">
            {previousAppointments.map((appointment) => (
              <Card key={appointment.id} className="bg-white/60 rounded-2xl overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-20 h-20 bg-[#6B3F1D]/10 rounded-lg flex items-center justify-center">
                      <Calendar className="h-8 w-8 text-[#6B3F1D]" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-display text-lg text-foreground">
                        {appointment.stylist_id?.business_name || 'Stylist'}
                      </h4>
                      <p className="text-foreground/80 text-sm">
                        {new Date(appointment.appointment_date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })} at {appointment.appointment_time}
                      </p>
                      <p className="text-foreground/80 text-sm">
                        €{appointment.total_amount} • {appointment.services?.length || 0} service(s)
                      </p>
                      <Button variant="outline" size="sm" className="mt-2">Book Again</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-white/60 rounded-2xl">
            <CardContent className="p-6">
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-foreground/40 mx-auto mb-4" />
                <p className="text-foreground/60">No previous appointments</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

const OrdersTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Product Orders content goes here.</CardContent></Card>
);

const SettingsTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Settings content goes here.</CardContent></Card>
);

export default function EditClientProfile() {
  const { user } = useUnifiedAuth();
  // Memoize userType to prevent unnecessary re-renders
  const userType = useMemo(() => {
    return user?.user_type;
  }, [user?.user_type]);
  
  return (
    <div className="bg-[#e7cfb1] min-h-screen text-[#1a0f0a] font-body">
       {userType && <UserTypeBanner userType={userType} />} 
      <main className="container mx-auto py-8">
        <Link to="/">
            <Button variant="ghost" className="mb-4 text-sm hover:bg-black/5">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
        </Link>
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <aside className="w-full lg:w-1/3">
            <ClientSidebar />
          </aside>
          <main className="w-full lg:w-2/3">
            <Tabs defaultValue="favorites" className="w-full">
              <TabsList className="bg-transparent p-0 h-auto border-b border-[#6B3F1D]/20 mb-6 w-full justify-start">
                <TabsTrigger value="appointments" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Appointments</TabsTrigger>
                <TabsTrigger value="favorites" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Favorites</TabsTrigger>
                <TabsTrigger value="orders" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Product Orders</TabsTrigger>
                <TabsTrigger value="settings" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="appointments">
                <AppointmentsTab />
              </TabsContent>
              <TabsContent value="favorites">
                <FavoritesTab />
              </TabsContent>
              <TabsContent value="orders">
                <OrdersTab />
              </TabsContent>
              <TabsContent value="settings">
                <SettingsTab />
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </main>
    </div>
  );
}
