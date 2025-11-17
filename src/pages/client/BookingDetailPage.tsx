// /src/pages/client/BookingDetailPage.tsx
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowLeft, Calendar, Clock, MapPin, Scissors, CheckCircle, XCircle, Clock as ClockIcon, Download, RefreshCw } from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
 const { user: _user } = useAuth(); // Will be used in future implementation
 
  const { data: booking, isLoading, refetch } = useQuery({
    queryKey: ['booking', id],
    queryFn: async () => {
      const res = await fetch(`/api/bookings/${id}`);
      if (!res.ok) throw new Error('Booking not found');
      return res.json();
    },
    enabled: !!id,
  });

  const handleResyncCalendar = async () => {
    try {
      const res = await fetch(`/api/bookings/${id}/calendar-sync`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to resync calendar');
      await refetch();
      toast({ title: 'Calendar event updated', description: 'Your calendar has been synced.' });
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: 'Failed to sync with calendar. Please try again.',
        variant: 'destructive'
      });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to bookings
        </Button>
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h2 className="text-2xl font-bold mb-4">Booking not found</h2>
        <Button asChild>
          <Link to="/bookings">View all bookings</Link>
        </Button>
      </div>
    );
  }

  const isUpcoming = new Date(booking.appointment_date) >= new Date();
  const statusIcons = {
    confirmed: <CheckCircle className="h-5 w-5 text-green-500" />,
    cancelled: <XCircle className="h-5 w-5 text-red-500" />,
    pending: <ClockIcon className="h-5 w-5 text-amber-500" />,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to bookings
      </Button>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="md:w-2/3 space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold mb-2">Booking #{booking.id}</h1>
              <div className="flex items-center gap-2 text-lg mb-6">
                {statusIcons[booking.status as keyof typeof statusIcons]}
                <span className="capitalize">{booking.status}</span>
              </div>
            </div>
            {isUpcoming && booking.status === 'confirmed' && (
              <Button variant="outline" size="sm" asChild>
                <a 
                  href={`/api/bookings/${id}/receipt`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" /> Receipt
                </a>
              </Button>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Appointment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Date</p>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>{format(new Date(booking.appointment_date), 'PPP')}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Time</p>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>{booking.appointment_time} - {booking.end_time}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Stylist</p>
                  <div className="flex items-center gap-2">
                    <Scissors className="h-4 w-4" />
                    <span>{booking.stylist_name}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Location</p>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{booking.location || 'In-person appointment'}</span>
                  </div>
                </div>
              </div>

              {booking.notes && (
                <div className="pt-4 border-t">
                  <p className="text-sm font-medium text-muted-foreground mb-2">Notes</p>
                  <p className="text-sm">{booking.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Services</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {booking.services?.map((service: any, index: number) => (
                  <div key={index} className="flex justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium">{service.name}</p>
                      <p className="text-sm text-muted-foreground">{service.duration} min</p>
                    </div>
                    <p className="font-medium">
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'EUR',
                      }).format(service.price / 100)}
                    </p>
                  </div>
                ))}
                <div className="flex justify-between pt-2 font-bold text-lg">
                  <span>Total</span>
                  <span>
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'EUR',
                    }).format(booking.total_amount / 100)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:w-1/3 space-y-4">
          {isUpcoming && booking.status === 'confirmed' && (
            <Card>
              <CardHeader>
                <CardTitle>Calendar</CardTitle>
                <CardDescription>Add this event to your calendar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {booking.client_calendar_event_id ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span>Added to your Google Calendar</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600">
                    <ClockIcon className="h-5 w-5" />
                    <span>Not in your calendar</span>
                  </div>
                )}
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={handleResyncCalendar}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  {booking.client_calendar_event_id ? 'Resync Calendar' : 'Add to Calendar'}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Need help?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Contact your stylist or our support team if you have any questions about your booking.
              </p>
              <div className="space-y-2">
                <Button variant="outline" className="w-full" asChild>
                  <a href={`mailto:${booking.stylist_email}?subject=Question about booking #${booking.id}`}>
                    Contact Stylist
                  </a>
                </Button>
                <Button variant="outline" className="w-full" asChild>
                  <a href="mailto:support@strandly.com">Contact Support</a>
                </Button>
              </div>
            </CardContent>
          </Card>

          {isUpcoming && booking.status === 'confirmed' && (
            <Button 
              variant="destructive" 
              className="w-full"
              onClick={async () => {
                if (window.confirm('Are you sure you want to cancel this booking?')) {
                  try {
                    const res = await fetch(`/api/bookings/${id}/cancel`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ reason: 'Cancelled by client' })
                    });
                    if (!res.ok) throw new Error('Failed to cancel booking');
                    await refetch();
                    toast({ title: 'Booking cancelled', description: 'Your booking has been cancelled.' });
                  } catch (error) {
                    toast({
                      title: 'Error',
                      description: 'Failed to cancel booking. Please try again.',
                      variant: 'destructive'
                    });
                  }
                }
              }}
            >
              Cancel Booking
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}