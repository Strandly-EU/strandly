import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowLeft, Calendar, Clock, MapPin, Scissors, CheckCircle, XCircle, Clock as ClockIcon, Download, RefreshCw, CreditCard } from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { useBookings } from '@/hooks/useBookings';
import { buildBookingApiUrl } from '@/lib/api-config';
import { AddToCalendarButton } from '@/components/shared/AddToCalendarButton';
import { addMinutes } from 'date-fns';

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { cancelBooking, getBooking } = useBookings();

  const { data: booking, isLoading, refetch } = useQuery({
    queryKey: ['booking', id],
    queryFn: async () => {
      if (!id) throw new Error('Booking ID is required');
      return getBooking(Number(id));
    },
    enabled: !!id,
  });

  const handleResyncCalendar = async () => {
    if (!id) return;
    try {
      const res = await fetch(buildBookingApiUrl(`/bookings/${id}/calendar-sync`), { method: 'POST' });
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
    pending_payment: <CreditCard className="h-5 w-5 text-orange-500" />,
    completed: <CheckCircle className="h-5 w-5 text-blue-500" />,
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'Awaiting Payment';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl font-body">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-8 hover:bg-strandly-brown/5 text-strandly-brown">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to bookings
      </Button>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-2/3 space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <h1 className="text-4xl font-display text-foreground mb-3 tracking-tight">Booking #{booking.id}</h1>
              <div className="flex items-center gap-3 text-lg font-medium">
                {statusIcons[booking.status as keyof typeof statusIcons] || <ClockIcon className="h-5 w-5 text-amber-500" />}
                <span className="text-foreground/80">{getStatusLabel(booking.status)}</span>
              </div>
            </div>
            <div className="flex gap-2">
              {booking.status === 'confirmed' && booking.receipt_url && (
                <Button variant="outline" size="sm" asChild className="rounded-xl border-strandly-brown/20 text-strandly-brown hover:bg-strandly-brown/5">
                  <a
                    href={booking.receipt_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" /> Receipt
                  </a>
                </Button>
              )}
            </div>
          </div>

          <Card className="rounded-3xl border-strandly-brown/10 shadow-warm overflow-hidden">
            <CardHeader className="bg-strandly-brown/5 py-4 border-b border-strandly-brown/10">
              <CardTitle className="text-xl font-display">Appointment Details</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-foreground/40 uppercase tracking-wider">Date</p>
                  <div className="flex items-center gap-2.5 text-foreground/80">
                    <Calendar className="h-5 w-5 text-strandly-brown" />
                    <span className="font-medium">{format(new Date(booking.appointment_date), 'EEEE, MMMM do, yyyy')}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-foreground/40 uppercase tracking-wider">Time</p>
                  <div className="flex items-center gap-2.5 text-foreground/80">
                    <Clock className="h-5 w-5 text-strandly-brown" />
                    <span className="font-medium">{booking.appointment_time} {booking.end_time ? `- ${booking.end_time}` : ''}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-foreground/40 uppercase tracking-wider">Stylist</p>
                  <div className="flex items-center gap-2.5 text-foreground/80">
                    <Scissors className="h-5 w-5 text-strandly-brown" />
                    <span className="font-medium">{booking.stylist.name}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-foreground/40 uppercase tracking-wider">Location</p>
                  <div className="flex items-center gap-2.5 text-foreground/80">
                    <MapPin className="h-5 w-5 text-strandly-brown" />
                    <span className="font-medium">{booking.stylist.location_city || 'In-person appointment'}</span>
                  </div>
                </div>
              </div>

              {booking.notes && (
                <div className="pt-6 border-t border-strandly-brown/10">
                  <p className="text-xs font-semibold text-foreground/40 uppercase tracking-wider mb-2">My Notes</p>
                  <p className="text-foreground/70 italic bg-strandly-brown/5 p-4 rounded-2xl border border-strandly-brown/10">"{booking.notes}"</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-strandly-brown/10 shadow-warm overflow-hidden">
            <CardHeader className="bg-strandly-brown/5 py-4 border-b border-strandly-brown/10">
              <CardTitle className="text-xl font-display">Services</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {booking.services?.map((service: any, index: number) => (
                  <div key={index} className="flex justify-between items-center py-3 border-b border-strandly-brown/5 last:border-0 hover:bg-strandly-brown/[0.02] transition-colors -mx-2 px-2 rounded-lg">
                    <div>
                      <p className="font-semibold text-foreground">{service.name}</p>
                      <p className="text-sm text-foreground/50">{service.duration} mins</p>
                    </div>
                    <p className="font-bold text-foreground">
                      {new Intl.NumberFormat('de-DE', {
                        style: 'currency',
                        currency: 'EUR',
                      }).format(Number(service.price))}
                    </p>
                  </div>
                ))}
                <div className="flex justify-between pt-4 border-t border-strandly-brown/20 font-bold text-2xl text-strandly-brown font-display">
                  <span>Total</span>
                  <span>
                    {new Intl.NumberFormat('de-DE', {
                      style: 'currency',
                      currency: 'EUR',
                    }).format(Number(booking.total_amount))}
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
                {booking.google_calendar_event_id ? (
                  <div className="flex items-center gap-2 text-green-600 mb-4">
                    <CheckCircle className="h-5 w-5" />
                    <span className="text-sm font-medium">Automatic sync active</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600 mb-4">
                    <ClockIcon className="h-5 w-5" />
                    <span className="text-sm font-medium">Manual add required</span>
                  </div>
                )}
                
                <div className="space-y-2">
                  <AddToCalendarButton 
                    variant="outline"
                    className="w-full h-10 rounded-xl"
                    event={{
                      title: `Appointment with ${booking.stylist?.name || 'Stylist'}`,
                      description: `Services: ${booking.services.map((s: any) => s.name).join(', ')}`,
                      startTime: `${booking.appointment_date} ${booking.appointment_time}`,
                      endTime: booking.end_time 
                        ? `${booking.appointment_date} ${booking.end_time}`
                        : format(addMinutes(new Date(`${booking.appointment_date}T${booking.appointment_time}`), 60), 'yyyy-MM-dd HH:mm'),
                      location: booking.stylist?.location_city || 'Strandly Appointment'
                    }}
                  />
                  <Button
                    variant="ghost"
                    className="w-full text-xs text-foreground/40 hover:text-foreground"
                    onClick={handleResyncCalendar}
                  >
                    <RefreshCw className="h-3 w-3 mr-2" />
                    Force Resync Google
                  </Button>
                </div>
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
              className="w-full h-10 rounded-xl"
              onClick={async () => {
                if (window.confirm('Are you sure you want to cancel this booking? This will also remove it from your calendar.')) {
                  try {
                    await cancelBooking(Number(id), 'Cancelled by client');
                    await refetch();
                    toast({ title: 'Booking cancelled', description: 'Your booking has been cancelled and calendar updated.' });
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