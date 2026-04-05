import { logger } from '@/utils/logger';

import React, { useState } from 'react';
import { Calendar, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBookings, Booking } from '@/hooks/useBookings';
import { BookingCard } from '@/components/booking/BookingCard';
import { RescheduleBookingModal } from '@/components/booking/RescheduleBookingModal';

const BookingsPage: React.FC = () => {
  const { bookings, loading, error, cancelBooking, fetchBookings, rescheduleBooking } = useBookings();
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled' | 'completed'>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    if (filter === 'pending') return booking.status === 'pending' || booking.status === 'pending_payment';
    return booking.status === filter;
  });

  const handleCancelBooking = async (bookingId: number) => {
    if (!window.confirm('Are you sure you want to cancel this booking? A refund will be processed if payment was made.')) {
      return;
    }

    setCancellingId(bookingId);
    try {
      await cancelBooking(bookingId, 'Cancelled by client', true);
      // Refresh bookings
      await fetchBookings();
    } catch (error) {
      logger.error('Error cancelling booking:', error);
      alert('Failed to cancel booking. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleReschedule = async (bookingId: number, newDate: string, newTime: string) => {
    try {
      await rescheduleBooking(bookingId, newDate, newTime);
      await fetchBookings(); // Refresh list
    } catch (error) {
       logger.error('Error rescheduling booking:', error);
       alert('Failed to reschedule booking.');
    }
  };

  if (loading && bookings.length === 0) {
  return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-strandly-brown" />
            <span className="ml-2 text-lg text-strandly-brown">Loading your bookings...</span>
          </div>
        </div>
              </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-display text-strandly-brown mb-2">Error Loading Bookings</h2>
            <p className="text-strandly-brown/70 mb-4">{error}</p>
            <Button onClick={() => fetchBookings()} variant="default">
              Try Again
              </Button>
            </div>
          </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-warm-beige/30 py-8 px-4 font-body">
      <div className="container mx-auto">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8 p-6 rounded-3xl bg-white/50 border border-strandly-brown/10 backdrop-blur-md shadow-warm relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Calendar className="w-24 h-24 text-strandly-brown" />
            </div>
            <div className="relative z-10">
              <h1 className="text-4xl sm:text-5xl font-display text-foreground mb-2">
                My Bookings
              </h1>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-lg text-foreground/60 max-w-lg">
                  View and manage your upcoming hair appointments, payments, and history.
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => fetchBookings()}
                  disabled={loading}
                  className="w-full sm:w-auto rounded-xl border-strandly-brown/20 text-strandly-brown hover:bg-strandly-brown/10 bg-white"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
            </div>
          </div>

          {/* Filter Tabs */}
          <Tabs value={filter} onValueChange={(value) => setFilter(value as any)} className="mb-8">
            <TabsList className="flex w-full overflow-x-auto overflow-y-hidden bg-white/40 border border-strandly-brown/10 backdrop-blur-sm no-scrollbar justify-start h-auto p-1.5 gap-1.5 rounded-2xl">
              <TabsTrigger value="all" className="flex-shrink-0 px-5 py-2.5 rounded-xl transition-all data-[state=active]:bg-strandly-brown data-[state=active]:text-white data-[state=active]:shadow-md">
                All ({bookings.length})
              </TabsTrigger>
              <TabsTrigger value="pending" className="flex-shrink-0 px-5 py-2.5 rounded-xl transition-all data-[state=active]:bg-strandly-brown data-[state=active]:text-white data-[state=active]:shadow-md">
                Pending ({bookings.filter(b => b.status === 'pending' || b.status === 'pending_payment').length})
              </TabsTrigger>
              <TabsTrigger value="confirmed" className="flex-shrink-0 px-5 py-2.5 rounded-xl transition-all data-[state=active]:bg-strandly-brown data-[state=active]:text-white data-[state=active]:shadow-md">
                Confirmed ({bookings.filter(b => b.status === 'confirmed').length})
              </TabsTrigger>
              <TabsTrigger value="cancelled" className="flex-shrink-0 px-5 py-2.5 rounded-xl transition-all data-[state=active]:bg-strandly-brown data-[state=active]:text-white data-[state=active]:shadow-md">
                Cancelled ({bookings.filter(b => b.status === 'cancelled').length})
              </TabsTrigger>
              <TabsTrigger value="completed" className="flex-shrink-0 px-5 py-2.5 rounded-xl transition-all data-[state=active]:bg-strandly-brown data-[state=active]:text-white data-[state=active]:shadow-md">
                Completed ({bookings.filter(b => b.status === 'completed').length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={filter} className="mt-8">
            {filteredBookings.length === 0 ? (
                <div className="text-center py-20 bg-white/30 rounded-3xl border border-dashed border-strandly-brown/20 backdrop-blur-sm">
                  <div className="bg-strandly-brown/5 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Calendar className="h-10 w-10 text-strandly-brown/40" />
                  </div>
                  <h3 className="text-2xl font-display text-foreground mb-2">
                    No {filter === 'all' ? '' : filter} bookings found
                </h3>
                  <p className="text-foreground/50 max-w-xs mx-auto">
                    {filter === 'all' 
                      ? 'You haven\'t made any bookings yet. Start by finding a stylist!' 
                      : `You don't have any ${filter} bookings at the moment.`
                  }
                </p>
                <Button className="mt-6 bg-strandly-brown text-white hover:bg-strandly-brown/90 shadow-lg rounded-2xl h-11 px-8">
                  Find a Stylist
                </Button>
                </div>
          ) : (
                <div className="grid grid-cols-1 gap-6">
                  {filteredBookings.map((booking) => (
                    <BookingCard 
                      key={booking.id} 
                      booking={booking} 
                      role="client"
                      onCancel={handleCancelBooking}
                      onReschedule={(b) => {
                        setSelectedBooking(b);
                        setIsRescheduleModalOpen(true);
                      }}
                      isProcessing={cancellingId === booking.id}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Shared Modals */}
          {selectedBooking && (
            <RescheduleBookingModal
              isOpen={isRescheduleModalOpen}
              onClose={() => {
                setIsRescheduleModalOpen(false);
                setSelectedBooking(null);
                fetchBookings(); // Refresh list just in case
              }}
              onReschedule={handleReschedule}
              booking={selectedBooking}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingsPage;
sPage;