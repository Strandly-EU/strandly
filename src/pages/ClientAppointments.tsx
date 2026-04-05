import { logger } from '@/utils/logger';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Heart, Calendar, RefreshCw } from "lucide-react";
import { Link } from 'react-router-dom';
import { useBookings } from '@/hooks/useBookings';
import { BookingCard } from '@/components/booking/BookingCard';
import { RescheduleBookingModal } from '@/components/booking/RescheduleBookingModal';
import { useToastSimple } from '@/hooks/use-toast-simple';
import type { Booking } from '@/hooks/useBookings';
import { useFavorites } from '@/hooks/useFavorites';
import { StylistCard as StylistCardComponent } from '@/components/ui/stylist-card';

const FavoritesTab = () => {
  const { favorites, loading, refetch, removeFromFavorites } = useFavorites();

  useEffect(() => {
    refetch();
  }, [refetch]);

  const handleToggleFavorite = async (stylistId: string) => {
    await removeFromFavorites(stylistId);
    await refetch();
  };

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
      <Card className="bg-[#F3EFEA] border-none shadow-sm rounded-2xl">
        <CardContent className="p-6">
          <div className="text-center py-8">
            <div className="bg-strandly-brown/10 rounded-full p-3 w-12 h-12 mx-auto mb-4 flex items-center justify-center">
              <Heart className="h-6 w-6 text-strandly-brown" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No favorites yet</h3>
            <p className="text-sm text-foreground/60 mt-2">Browse stylists and add them to your favorites!</p>
            <Link to="/search">
              <Button className="mt-4 bg-strandly-brown text-white hover:bg-strandly-brown/90">
                Find Stylists
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {favorites.map((stylist) => (
        <StylistCardComponent
          key={stylist.id}
          stylist={{
            id: String(stylist.id),
            name: stylist.business_name || `${stylist.first_name || ''} ${stylist.last_name || ''}`.trim() || 'Unknown Stylist',
            image: stylist.cover_image 
              ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${stylist.cover_image}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
              : undefined,
            rating: stylist.ratings || 0,
            location: stylist.bio || '',
            specialties: stylist.specialities || [],
            isFavorite: true
          }}
          showFavoriteButton={true}
          onToggleFavorite={handleToggleFavorite}
          className="w-full"
        />
      ))}
    </div>
  );
};

const AppointmentsTab = () => {
  const { bookings, loading, rescheduleBooking, cancelBooking, fetchBookings } = useBookings('client');
  const toastNotifications = useToastSimple();
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState<number | null>(null);

  // Fetch appointments data
  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleReschedule = async (bookingId: number, newDate: string, newTime: string) => {
    try {
      await rescheduleBooking(bookingId, newDate, newTime);
      await fetchBookings(); // Refresh list
    } catch (error) {
      logger.error('Error rescheduling booking:', error);
      toastNotifications.showBookingError('Failed to reschedule booking.');
    }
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

  if (loading && bookings.length === 0) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-foreground/10 rounded mb-4 w-1/4"></div>
          <div className="h-32 bg-foreground/5 rounded-2xl mb-6"></div>
          <div className="h-8 bg-foreground/10 rounded mb-4 w-1/4"></div>
          <div className="space-y-4">
            <div className="h-24 bg-foreground/5 rounded-2xl"></div>
            <div className="h-24 bg-foreground/5 rounded-2xl"></div>
          </div>
        </div>
      </div>
    );
  }

  const upcomingAppointments = bookings?.filter(apt => 
    (new Date(apt.appointment_date) > new Date() || (new Date(apt.appointment_date).toDateString() === new Date().toDateString())) && 
    (apt.status === 'confirmed' || apt.status === 'pending' || apt.status === 'pending_payment')
  ) || [];
  
  const previousAppointments = bookings?.filter(apt => 
    new Date(apt.appointment_date) < new Date() && 
    (new Date(apt.appointment_date).toDateString() !== new Date().toDateString()) || 
    apt.status === 'completed' || apt.status === 'cancelled'
  ) || [];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-2xl text-foreground">Upcoming</h3>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => fetchBookings()}
          disabled={loading}
          className="text-strandly-brown hover:bg-strandly-brown/5"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="space-y-4">
        {upcomingAppointments.length > 0 ? (
          upcomingAppointments.map((appointment) => (
            <BookingCard 
              key={appointment.id} 
              booking={appointment} 
              role="client"
              onCancel={handleCancel}
              onReschedule={(b: Booking) => {
                setSelectedBooking(b);
                setIsRescheduleModalOpen(true);
              }}
              isProcessing={isCancelling === appointment.id}
            />
          ))
        ) : (
          <Card className="bg-white/50 border-dashed border-strandly-brown/20 shadow-none rounded-2xl">
            <CardContent className="p-10">
              <div className="text-center">
                <div className="bg-strandly-brown/5 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                  <Calendar className="h-8 w-8 text-strandly-brown/40" />
                </div>
                <p className="text-foreground font-medium text-lg">No upcoming appointments</p>
                <p className="text-foreground/50 text-sm mt-1 max-w-xs mx-auto">Your upcoming appointments will appear here once you book.</p>
                <Link to="/search">
                  <Button className="mt-6 bg-strandly-brown text-white hover:bg-strandly-brown/90 px-8 rounded-xl h-11 shadow-md">
                    Book Now
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      
      <div className="pt-4">
        <h3 className="font-display text-2xl text-foreground mb-6">Previous</h3>
        {previousAppointments.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 opacity-80 hover:opacity-100 transition-opacity">
            {previousAppointments.map((appointment) => (
              <BookingCard 
                key={appointment.id} 
                booking={appointment} 
                role="client"
                isProcessing={isCancelling === appointment.id}
              />
            ))}
          </div>
        ) : (
          <Card className="bg-white/30 border border-strandly-brown/10 shadow-none rounded-2xl">
            <CardContent className="p-8 text-center">
              <Calendar className="h-10 w-10 text-foreground/20 mx-auto mb-3" />
              <p className="text-foreground/40 font-medium">No previous appointments</p>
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
            fetchBookings();
          }}
          onReschedule={handleReschedule}
          booking={selectedBooking}
        />
      )}
    </div>
  );
};

export default function ClientAppointments() {
  const [activeTab, setActiveTab] = useState("appointments");

  return (
    <div className="bg-warm-beige min-h-screen text-cocoa-brown font-body">
      <main className="container mx-auto py-8 px-4">
        <Link to="/">
          <Button variant="ghost" className="mb-4 text-sm hover:bg-strandly-brown/5 text-strandly-brown">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        
        <div className="mb-6">
          <h1 className="font-display text-3xl md:text-4xl text-foreground mb-2">My Appointments</h1>
          <p className="text-foreground/70">Manage your bookings and find your favorite stylists</p>
        </div>

        <Tabs 
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <TabsList className="bg-transparent p-0 h-auto border-b border-strandly-brown/20 mb-6 w-full justify-start">
            <TabsTrigger value="appointments" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Appointments</TabsTrigger>
            <TabsTrigger value="favorites" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground">Favorites</TabsTrigger>
          </TabsList>

          <TabsContent value="appointments">
            <AppointmentsTab />
          </TabsContent>
          <TabsContent value="favorites">
            <FavoritesTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
