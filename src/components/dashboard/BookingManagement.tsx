import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  MoreVertical,
  CreditCard,
  RefreshCw
} from 'lucide-react';
import { useBookings } from '@/hooks/useBookings';
import { AddToCalendarButton } from '@/components/shared/AddToCalendarButton';

// interface Booking {
//   id: string;
//   client_name: string;
//   client_email: string;
//   client_phone: string;
//   service_name: string;
//   service_duration: number;
//   service_price: string;
//   booking_date: string;
//   booking_time: string;
//   status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
//   notes?: string;
//   location?: string;
//   created_at: string;
// }

const BookingManagement: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Use the custom hook for real data
  const {
    bookings = [],
    loading,
    fetchBookings,
    // error,
    updateBookingStatus,
    stats,
    // isUpdating
  } = useBookings('stylist');

  const filteredBookings = bookings.filter(booking => {
    const matchesFilter = filter === 'all' || booking.status === filter || 
      (filter === 'pending' && booking.status === 'pending_payment');
    const matchesSearch = (booking.client_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (booking.service_name || booking.services?.[0]?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'confirmed': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending_payment': return <CreditCard className="w-4 h-4" />;
      case 'pending': return <AlertCircle className="w-4 h-4" />;
      case 'confirmed': return <CheckCircle className="w-4 h-4" />;
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'cancelled': return <XCircle className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'Awaiting Payment';
      case 'pending': return 'Pending';
      case 'confirmed': return 'Confirmed';
      case 'completed': return 'Completed';
      case 'cancelled': return 'Cancelled';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const handleStatusUpdate = async (bookingId: string, newStatus: string) => {
    await updateBookingStatus(bookingId, newStatus);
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
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-strandly-brown border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-foreground">My Bookings</h2>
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
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Calendar className="w-4 h-4 mr-2" />
            Calendar View
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => fetchBookings()}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Bookings</p>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              </div>
              <Calendar className="w-8 h-8 text-strandly-brown" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Confirmed</p>
                <p className="text-2xl font-bold text-blue-600">{stats.confirmed}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search bookings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-strandly-brown/30 rounded-lg focus:ring-2 focus:ring-strandly-brown focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Tabs value={filter} onValueChange={(value) => setFilter(value as any)}>
                <TabsList className="bg-strandly-brown/10 flex w-full overflow-x-auto overflow-y-hidden no-scrollbar justify-start h-auto p-1 gap-1">
                  <TabsTrigger value="all" className="flex-shrink-0">All</TabsTrigger>
                  <TabsTrigger value="pending" className="flex-shrink-0">Pending</TabsTrigger>
                  <TabsTrigger value="confirmed" className="flex-shrink-0">Confirmed</TabsTrigger>
                  <TabsTrigger value="completed" className="flex-shrink-0">Completed</TabsTrigger>
                  <TabsTrigger value="cancelled" className="flex-shrink-0">Cancelled</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bookings List */}
      <div className="space-y-4">
        {filteredBookings.length === 0 ? (
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="py-12">
              <div className="text-center">
                <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-display text-foreground mb-2">No Bookings Found</h3>
                <p className="text-muted-foreground">
                  {searchTerm || filter !== 'all'
                    ? 'No bookings match your current filters.'
                    : 'You don\'t have any bookings yet. Share your profile to start getting clients!'}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          filteredBookings.map((booking) => (
            <Card key={booking.id} className="bg-background border-strandly-brown/30 shadow-warm">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-display font-semibold text-foreground">
                          {booking.client_name || 'Client'}
                        </h3>
                        <p className="text-muted-foreground">{booking.service_name || booking.services?.[0]?.name || 'Service'}</p>
                      </div>
                      <Badge className={`${getStatusColor(booking.status)} flex items-center gap-1`}>
                        {getStatusIcon(booking.status)}
                        {getStatusLabel(booking.status)}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-strandly-brown" />
                        <span className="text-muted-foreground">
                          {formatDate(booking.booking_date || booking.appointment_date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-strandly-brown" />
                        <span className="text-muted-foreground">
                          {formatTime(booking.booking_time || booking.appointment_time)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-strandly-brown" />
                        <span className="text-muted-foreground">
                          {booking.service_duration || booking.duration || booking.services?.[0]?.duration || 0} minutes
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">
                          {booking.service_price || booking.price || booking.services?.[0]?.price || '0.00'}
                        </span>
                      </div>
                    </div>

                    {booking.notes && (
                      <div className="mt-3 p-3 bg-strandly-brown/5 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          <strong>Notes:</strong> {booking.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <AddToCalendarButton
                      event={{
                        title: `Appointment with ${booking.client_name || 'Client'}`,
                        description: `Service: ${booking.service_name || booking.services?.[0]?.name || 'Service'}\nNotes: ${booking.notes || 'None'}`,
                        startTime: `${booking.booking_date || booking.appointment_date} ${booking.booking_time || booking.appointment_time}`,
                        endTime: booking.end_time ? `${booking.booking_date || booking.appointment_date} ${booking.end_time}` : `${booking.booking_date || booking.appointment_date} ${booking.appointment_time}`, // Fallback
                        location: 'Strandly Appointment'
                      }}
                      variant="outline"
                      size="sm"
                    />
                    {(booking.status === 'pending' || booking.status === 'pending_payment') && (
                      <>
                        <Button
                          onClick={() => handleStatusUpdate(booking.id.toString(), 'confirmed')}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          Confirm
                        </Button>
                        <Button
                          onClick={() => handleStatusUpdate(booking.id.toString(), 'cancelled')}
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                    {booking.status === 'confirmed' && (
                      <Button
                        onClick={() => handleStatusUpdate(booking.id.toString(), 'completed')}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Mark Complete
                      </Button>
                    )}
                    <Button size="sm" variant="outline">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default BookingManagement;