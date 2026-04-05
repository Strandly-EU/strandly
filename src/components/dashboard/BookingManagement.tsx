import React, { useState } from 'react';
import {
  Calendar,
  Search,
  CheckCircle,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useBookings } from '@/hooks/useBookings';
import { BookingCard } from '@/components/booking/BookingCard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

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

  const handleStatusUpdate = async (bookingId: string, newStatus: string) => {
    await updateBookingStatus(bookingId, newStatus);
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
          <h2 className="text-3xl font-display font-bold text-foreground tracking-tight">My Bookings</h2>
          <p className="text-cocoa-brown/70 mt-1">
            Manage your hair styling appointments and client schedule
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => fetchBookings()}
            disabled={loading}
            className="h-10 rounded-xl border-strandly-brown/20 bg-white/50 text-strandly-brown hover:bg-strandly-brown/5 shadow-sm"
          >
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-10 rounded-xl border-strandly-brown/20 bg-white/50 text-strandly-brown hover:bg-strandly-brown/5 shadow-sm"
          >
            <Calendar className="w-4 h-4 mr-2" />
            Calendar View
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
            <BookingCard 
              key={booking.id} 
              booking={booking as any} 
              role="stylist"
              onStatusUpdate={handleStatusUpdate}
              isProcessing={loading}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default BookingManagement;