import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Calendar, Clock, MapPin, Scissors, CheckCircle, XCircle, Clock as ClockIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { buildBookingApiUrl } from '@/lib/api-config';

type Booking = {
  id: string;
  status: 'confirmed' | 'cancelled' | 'pending';
  appointment_date: string;
  appointment_time: string;
  end_time: string;
  stylist_name: string;
  location?: string;
  services: Array<{
    name: string;
  }>;
};

export default function BookingsPage() {
  const { user } = useAuth();

  const { data: bookings, isLoading } = useQuery<Booking[]>({
    queryKey: ['user-bookings'],
    queryFn: async () => {
      const res = await fetch(buildBookingApiUrl('/bookings'));
      if (!res.ok) throw new Error('Failed to fetch bookings');
      return res.json();
    },
    enabled: !!user?.id,
  });

  const upcoming = bookings?.filter(b => new Date(b.appointment_date) >= new Date()) || [];
  const past = bookings?.filter(b => new Date(b.appointment_date) < new Date()) || [];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold">My Bookings</h1>
        <Button asChild className="w-full sm:w-auto">
          <Link to="/book/new">Book New Appointment</Link>
        </Button>
      </div>

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-xs">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : upcoming.length > 0 ? (
            <div className="grid gap-4">
              {upcoming.map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No upcoming bookings</p>
                <Button variant="link" className="mt-2" asChild>
                  <Link to="/book/new">Book an appointment</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="past">
          {past.length > 0 ? (
            <div className="grid gap-4">
              {past.map((booking) => (
                <BookingCard key={booking.id} booking={booking} isPast />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No past bookings</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function BookingCard({ booking, isPast = false }: { booking: Booking; isPast?: boolean }) {
  const statusIcons = {
    confirmed: <CheckCircle className="h-4 w-4 text-green-500" />,
    cancelled: <XCircle className="h-4 w-4 text-red-500" />,
    pending: <ClockIcon className="h-4 w-4 text-amber-500" />,
  };

  return (
    <Card className="hover:shadow-md transition-shadow overflow-hidden">
      <Link to={`/bookings/${booking.id}`} className="block hover:no-underline">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <CardTitle className="text-lg line-clamp-1">
                {booking.services.map((s) => s.name).join(', ')}
              </CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                {statusIcons[booking.status]}
                <span className="capitalize">{booking.status}</span>
              </CardDescription>
            </div>
            <div className="text-sm text-muted-foreground whitespace-nowrap">
              #{booking.id}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span>{format(new Date(booking.appointment_date), 'PPP')}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span>{booking.appointment_time} - {booking.end_time}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Scissors className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="line-clamp-1">{booking.stylist_name}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <span className="line-clamp-2">{booking.location || 'In-person appointment'}</span>
            </div>
          </div>
          {!isPast && booking.status !== 'cancelled' && (
            <Button variant="outline" className="mt-4 w-full" size="sm" asChild>
              <div>View Details</div>
            </Button>
          )}
        </CardContent>
      </Link>
    </Card>
  );
}
