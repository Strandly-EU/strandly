import { logger } from '@/utils/logger';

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
import { useClientAuth } from '@/contexts/ClientAuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { UserTypeBanner } from '@/components/ui/UserTypeBanner';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useBookings } from '@/hooks/useBookings';
import { RescheduleBookingModal } from '@/components/booking/RescheduleBookingModal';
import { useToastSimple } from '@/hooks/use-toast-simple';
import type { Booking } from '@/hooks/useBookings';
import { useFavorites } from '@/hooks/useFavorites';
import { StylistCard } from '@/components/ui/stylist-card';

const ClientSidebar = () => {
  const { user: clientUser, isLoading, refetch: refetchClientUser } = useClientAuth();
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

  useEffect(() => {
    if (clientUser) {
      setFormData({
        first_name: clientUser.firstName || '',
        last_name: clientUser.lastName || '',
        email: clientUser.email || '',
        phone_number: '', // Client profiles don't have phone_number yet
        bio: '', // Client profiles don't have bio yet
        gender: '', // Client profiles don't have gender yet
        location: '' // Client profiles don't have location yet
      });
    }
  }, [clientUser]);

  const handleEdit = () => {
    if (clientUser) {
      setFormData({
        first_name: clientUser.firstName || '',
        last_name: clientUser.lastName || '',
        email: clientUser.email || '',
        phone_number: '', // Client profiles don't have phone_number yet
        bio: '', // Client profiles don't have bio yet
        gender: '', // Client profiles don't have gender yet
        location: '' // Client profiles don't have location yet
      });
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!clientUser?.directusId) return;
    
    try {
      setIsSaving(true);
      await simpleDirectusApi.updateUserProfile(clientUser.directusId, formData);
      refetchClientUser();
      setIsEditing(false);
    } catch (error) {
      logger.error('Failed to save client profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <Card className="bg-[#d9b994] border-strandly-brown/20 shadow-elegant rounded-2xl p-6 md:p-8">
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
    <Card className="bg-[#d9b994] border-strandly-brown/20 shadow-elegant rounded-2xl p-6 md:p-8">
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
              src="" // Client profiles don't have avatar yet
              alt={clientUser?.firstName} 
            />
            <AvatarFallback className="text-4xl bg-warm-beige text-foreground">
              {clientUser?.firstName?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-2 -right-2 bg-strandly-brown rounded-full p-1">
            <Edit className="h-3 w-3 text-white" />
          </div>
        </div>
        <h1 className="font-display text-3xl md:text-4xl text-foreground mb-1">
          {clientUser?.firstName} {clientUser?.lastName}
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
                <p className="text-foreground text-sm">{clientUser?.firstName}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Last Name</p>
                <p className="text-foreground text-sm">{clientUser?.lastName}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Email</p>
                <p className="text-foreground text-sm">{clientUser?.email}</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Phone Number</p>
                <p className="text-foreground text-sm">Not provided</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Gender</p>
                <p className="text-foreground text-sm">Not specified</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Location</p>
                <p className="text-foreground text-sm">Not provided</p>
              </div>
              <div>
                <p className="text-foreground/80 text-sm font-medium">Bio</p>
                <p className="text-foreground text-sm">Not provided</p>
              </div>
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
  const { favorites, loading, refetch } = useFavorites();

  useEffect(() => {
    refetch();
  }, [refetch]);

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-strandly-brown mx-auto"></div>
        <p className="text-sm text-muted-foreground mt-2">Loading favorites...</p>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className="text-center py-8">
        <Heart className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
        <h3 className="text-lg font-medium text-foreground">No favorites yet</h3>
        <p className="text-sm text-muted-foreground mt-2">Browse stylists and add them to your favorites!</p>
        <Link to="/search">
          <Button variant="outline" className="mt-4">
            Find Stylists
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {favorites.map((stylist) => (
        <StylistCard
          key={stylist.id}
          stylist={{
            id: String(stylist.id),
            name: stylist.business_name || `${stylist.first_name || ''} ${stylist.last_name || ''}`.trim() || 'Unknown Stylist',
            image: stylist.cover_image 
              ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${stylist.cover_image}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
              : undefined,
            rating: stylist.ratings || 0,
            location: stylist.location_city || '',
            specialties: stylist.specialities || [],
            isFavorite: true // It's in favorites tab
          }}
          showFavoriteButton={true}
          className="w-full"
        />
      ))}
    </div>
  );
};

const AppointmentsTab = () => {
  const navigate = useNavigate();
  const { bookings, loading, rescheduleBooking, cancelBooking, fetchBookings } = useBookings();
  const toastNotifications = useToastSimple();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState<number | null>(null);

  // Fetch appointments data
  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleReschedule = async (bookingId: number, newDate: string, newTime: string) => {
    await rescheduleBooking(bookingId, newDate, newTime);
    await fetchBookings(); // Refresh list
  };

  const handleCancel = async (bookingId: number) => {
    if (!confirm('Are you sure you want to cancel this appointment? A refund will be processed if payment was made.')) {
      return;
    }

    try {
      setIsCancelling(bookingId);
      await cancelBooking(bookingId, 'Customer cancellation', true); // Process refund
      toastNotifications.showBookingSuccess('Booking cancelled successfully. Refund processed if applicable.');
      await fetchBookings(); // Refresh list
    } catch (error) {
      logger.error('Error cancelling booking:', error);
      toastNotifications.showBookingError('Failed to cancel booking. Please try again.');
    } finally {
      setIsCancelling(null);
    }
  };

  if (loading) {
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

  const upcomingAppointments = bookings?.filter(apt => 
    new Date(apt.appointment_date) > new Date() && apt.status === 'confirmed'
  ) || [];
  
  const previousAppointments = bookings?.filter(apt => 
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
                    <div className="w-20 h-20 bg-strandly-brown/10 rounded-lg flex items-center justify-center">
                      <Calendar className="h-8 w-8 text-strandly-brown" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-display text-lg text-foreground">
                        {appointment.stylist?.name || 'Stylist'}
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
                        €{Number(appointment.total_amount).toFixed(2)} • {appointment.services?.length || 0} service(s)
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedBooking(appointment);
                            setIsRescheduleModalOpen(true);
                          }}
                        >
                          Reschedule
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-red-600"
                          onClick={() => handleCancel(appointment.id)}
                          disabled={isCancelling === appointment.id}
                        >
                          {isCancelling === appointment.id ? 'Cancelling...' : 'Cancel'}
                        </Button>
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
                <div className="bg-strandly-brown/10 rounded-full p-3">
                  <Calendar className="h-6 w-6 text-strandly-brown" />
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
                    <div className="w-20 h-20 bg-strandly-brown/10 rounded-lg flex items-center justify-center">
                      <Calendar className="h-8 w-8 text-strandly-brown" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-display text-lg text-foreground">
                        {appointment.stylist?.name || 'Stylist'}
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
                        €{Number(appointment.total_amount).toFixed(2)} • {appointment.services?.length || 0} service(s)
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-2"
                        onClick={() => {
                          if (appointment.stylist?.id) {
                            navigate(`/stylist/${appointment.stylist.id}`);
                          }
                        }}
                        disabled={!appointment.stylist?.id}
                      >
                        Book Again
                      </Button>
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

      {/* Reschedule Modal */}
      {selectedBooking && (
        <RescheduleBookingModal
          isOpen={isRescheduleModalOpen}
          onClose={() => {
            setIsRescheduleModalOpen(false);
            setSelectedBooking(null);
          }}
          onReschedule={handleReschedule}
          booking={selectedBooking}
        />
      )}
    </div>
  );
};



const SettingsTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Settings content goes here.</CardContent></Card>
);

export default function EditClientProfile() {
  const { user: clientUser } = useClientAuth();
  // Memoize userType to prevent unnecessary re-renders
  const userType = useMemo(() => {
    return clientUser?.userType;
  }, [clientUser?.userType]);
  
  return (
    <div className="bg-warm-beige min-h-screen text-cocoa-brown font-body">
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
            <Tabs 
              defaultValue="favorites" 
              value={new URLSearchParams(window.location.search).get('tab') || "favorites"}
              onValueChange={(val) => {
                const url = new URL(window.location.href);
                url.searchParams.set('tab', val);
                window.history.pushState({}, '', url);
              }}
              className="w-full"
            >
              <TabsList className="bg-transparent p-0 h-auto border-b border-strandly-brown/20 mb-6 w-full justify-start">
                <TabsTrigger value="appointments" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Appointments</TabsTrigger>
                <TabsTrigger value="favorites" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Favorites</TabsTrigger>

                <TabsTrigger value="settings" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="appointments">
                <AppointmentsTab />
              </TabsContent>
              <TabsContent value="favorites">
                <FavoritesTab />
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
