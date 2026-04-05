import { logger } from '@/utils/logger';

import React, { useState } from 'react';
import { Calendar, MapPin, Euro, AlertCircle, CheckCircle, XCircle, Loader2, CreditCard, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBookings, Booking } from '@/hooks/useBookings';
import { cn } from '@/lib/utils';

const BookingsPage: React.FC = () => {
  const { bookings, loading, error, cancelBooking, fetchBookings } = useBookings();
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled' | 'completed'>('all');

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    if (filter === 'pending') return booking.status === 'pending' || booking.status === 'pending_payment';
    return booking.status === filter;
  });

  const getStatusIcon = (status: Booking['status']) => {
  switch (status) {
      case 'pending_payment':
        return <CreditCard className="h-4 w-4 text-orange-500" />;
      case 'pending':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    case 'confirmed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: Booking['status']) => {
    switch (status) {
    case 'pending_payment':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
    case 'cancelled':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'completed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'Awaiting Payment';
      case 'pending': return 'Pending';
      case 'confirmed': return 'Confirmed';
      case 'cancelled': return 'Cancelled';
      case 'completed': return 'Completed';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    setCancellingId(bookingId);
    try {
      await cancelBooking(bookingId, 'Cancelled by client');
      // Refresh bookings
      await fetchBookings();
    } catch (error) {
      logger.error('Error cancelling booking:', error);
      alert('Failed to cancel booking. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  if (loading && bookings.length === 0) {
  return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-cocoa-brown" />
            <span className="ml-2 text-lg text-cocoa-brown">Loading your bookings...</span>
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
            <h2 className="text-2xl font-display text-cocoa-brown mb-2">Error Loading Bookings</h2>
            <p className="text-cocoa-brown/70 mb-4">{error}</p>
            <Button onClick={() => fetchBookings()} variant="default">
              Try Again
              </Button>
            </div>
          </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl sm:text-5xl font-display text-cocoa-brown mb-2">
              My Bookings
            </h1>
            <div className="flex items-center justify-between">
              <p className="text-lg text-cocoa-brown/70">
                Manage your hair styling appointments
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => fetchBookings()}
                disabled={loading}
                className="border-cocoa-brown/20 text-cocoa-brown hover:bg-cocoa-brown/10"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Filter Tabs */}
          <Tabs value={filter} onValueChange={(value) => setFilter(value as any)} className="mb-8">
            <TabsList className="flex w-full overflow-x-auto overflow-y-hidden bg-warm-beige border border-cocoa-brown/20 no-scrollbar justify-start h-auto p-1 gap-1">
              <TabsTrigger value="all" className="flex-shrink-0 data-[state=active]:bg-cocoa-brown data-[state=active]:text-warm-beige">
                All ({bookings.length})
              </TabsTrigger>
              <TabsTrigger value="pending" className="flex-shrink-0 data-[state=active]:bg-cocoa-brown data-[state=active]:text-warm-beige">
                Pending ({bookings.filter(b => b.status === 'pending' || b.status === 'pending_payment').length})
              </TabsTrigger>
              <TabsTrigger value="confirmed" className="flex-shrink-0 data-[state=active]:bg-cocoa-brown data-[state=active]:text-warm-beige">
                Confirmed ({bookings.filter(b => b.status === 'confirmed').length})
              </TabsTrigger>
              <TabsTrigger value="cancelled" className="flex-shrink-0 data-[state=active]:bg-cocoa-brown data-[state=active]:text-warm-beige">
                Cancelled ({bookings.filter(b => b.status === 'cancelled').length})
              </TabsTrigger>
              <TabsTrigger value="completed" className="flex-shrink-0 data-[state=active]:bg-cocoa-brown data-[state=active]:text-warm-beige">
                Completed ({bookings.filter(b => b.status === 'completed').length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={filter} className="mt-6">
            {filteredBookings.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-16 w-16 text-cocoa-brown/30 mx-auto mb-4" />
                  <h3 className="text-xl font-display text-cocoa-brown mb-2">
                    No {filter === 'all' ? '' : filter} bookings found
                </h3>
                  <p className="text-cocoa-brown/70">
                    {filter === 'all' 
                      ? 'You haven\'t made any bookings yet.' 
                      : `You don't have any ${filter} bookings.`
                  }
                </p>
                </div>
          ) : (
                <div className="grid gap-6">
                  {filteredBookings.map((booking) => (
                    <Card key={booking.id} className="bg-warm-beige border border-cocoa-brown/20 shadow-warm">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            {getStatusIcon(booking.status)}
                            <div>
                              <CardTitle className="text-xl font-display text-cocoa-brown">
                                {booking.stylist.name}
                              </CardTitle>
                              <div className="flex items-center space-x-2 mt-1">
                                <Badge className={cn("text-xs", getStatusColor(booking.status))}>
                                  {getStatusLabel(booking.status)}
                                </Badge>
                                {booking.stylist.location_city && (
                                  <div className="flex items-center text-sm text-cocoa-brown/70">
                                    <MapPin className="h-3 w-3 mr-1" />
                                    {booking.stylist.location_city}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-display text-cocoa-brown">
                              €{booking.total_amount.toFixed(2)}
                            </div>
                            {booking.discount_amount && booking.discount_amount > 0 && (
                              <div className="text-sm text-green-600">
                                -€{booking.discount_amount.toFixed(2)} discount
                      </div>
                            )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Appointment Details */}
                          <div className="space-y-4">
                            <div className="flex items-center space-x-3">
                              <Calendar className="h-5 w-5 text-cocoa-brown/70" />
                      <div>
                                <div className="font-medium text-cocoa-brown">
                                  {formatDate(booking.appointment_date)}
                      </div>
                                <div className="text-sm text-cocoa-brown/70">
                                  {formatTime(booking.appointment_time)}
                                  {booking.end_time && (
                                    <span> - {formatTime(booking.end_time)}</span>
                                  )}
                      </div>
                    </div>
                      </div>

                            {/* Services */}
                      <div>
                              <h4 className="font-medium text-cocoa-brown mb-2">Services:</h4>
                              <div className="space-y-1">
                                {booking.services.map((service, index) => (
                                  <div key={index} className="flex justify-between text-sm">
                                    <span className="text-cocoa-brown/70">{service.name}</span>
                                    <span className="text-cocoa-brown">€{service.price.toFixed(2)}</span>
                      </div>
                                ))}
                    </div>
                  </div>

                            {/* Payment Method */}
                            {booking.payment_method && (
                              <div className="flex items-center space-x-3">
                                <Euro className="h-5 w-5 text-cocoa-brown/70" />
                                <div className="text-sm text-cocoa-brown/70">
                                  Payment: {booking.payment_method.charAt(0).toUpperCase() + booking.payment_method.slice(1)}
                                </div>
                    </div>
                  )}

                            {/* Promo Code */}
                            {booking.promo_code && (
                              <div className="text-sm text-cocoa-brown/70">
                                Promo code: {booking.promo_code}
                    </div>
                  )}

                            {/* Notes */}
                            {booking.notes && (
                              <div className="text-sm text-cocoa-brown/70">
                                <strong>Notes:</strong> {booking.notes}
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="space-y-4">
                            <div className="text-sm text-cocoa-brown/70">
                              <div>Booking ID: #{booking.id}</div>
                              <div>Created: {new Date(booking.created_at).toLocaleDateString()}</div>
                            </div>

                            {/* Action Buttons */}
                            <div className="space-y-2">
                              {(booking.status === 'pending' || booking.status === 'pending_payment' || booking.status === 'confirmed') && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                                  onClick={() => handleCancelBooking(booking.id)}
                                  disabled={cancellingId === booking.id}
                                  className="w-full text-red-600 border-red-200 hover:bg-red-50"
                                >
                                  {cancellingId === booking.id ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                      Cancelling...
                                    </>
                                  ) : (
                                    'Cancel Booking'
                                  )}
                      </Button>
                    )}

                              {booking.status === 'completed' && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                                  className="w-full text-blue-600 border-blue-200 hover:bg-blue-50"
                      >
                                  Leave Review
                      </Button>
                    )}
                            </div>
                          </div>
                  </div>
                </CardContent>
              </Card>
                  ))}
          </div>
        )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default BookingsPage;