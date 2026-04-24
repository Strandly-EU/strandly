import React from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  CreditCard,
  User,
  Scissors,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Booking } from '@/hooks/useBookings';
import { format, addMinutes } from 'date-fns';
import { AddToCalendarButton } from '@/components/shared/AddToCalendarButton';

interface BookingCardProps {
  booking: Booking;
  role?: 'client' | 'stylist';
  onCancel?: (id: number) => void;
  onReschedule?: (booking: Booking) => void;
  onStatusUpdate?: (id: string, status: string) => void;
  isProcessing?: boolean;
}

export const BookingCard: React.FC<BookingCardProps> = ({
  booking,
  role = 'client',
  onCancel,
  onReschedule,
  onStatusUpdate,
  isProcessing = false
}) => {
  const [isExpanded, setIsExpanded] = React.useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending_payment': return <CreditCard className="h-4 w-4 text-orange-500" />;
      case 'pending': return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'confirmed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'cancelled': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'completed': return <CheckCircle className="h-4 w-4 text-blue-500" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_payment': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'confirmed': return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      case 'completed': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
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

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'EEEE, MMMM do, yyyy');
    } catch (e) {
      return dateString;
    }
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return '';
    try {
      // Handle both "HH:mm:ss" and "HH:mm"
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minutes} ${ampm}`;
    } catch (e) {
      return timeString;
    }
  };

  const totalDuration = booking.services.reduce((acc, s) => acc + (s.duration || 0), 0);
  const totalAmount = Number(booking.total_amount);

  return (
    <Card className="bg-white/80 backdrop-blur-sm border border-strandly-brown/20 shadow-warm hover:shadow-lg transition-all duration-300 rounded-2xl overflow-hidden group">
      <CardContent className="p-0">
        {/* Main Content Area */}
        <div className="p-5 flex flex-col md:flex-row gap-5">
          {/* Header Info (Profile/Stylist) */}
          <div className="flex items-center gap-4 min-w-[200px]">
            <div className="w-16 h-16 rounded-xl bg-strandly-brown/5 flex items-center justify-center border border-strandly-brown/10 overflow-hidden shrink-0">
              {role === 'client' ? (
                booking.stylist?.cover_image ? (
                   <img 
                    src={`${import.meta.env.VITE_DIRECTUS_URL}/assets/${booking.stylist.cover_image}`} 
                    alt={booking.stylist.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Scissors className="h-8 w-8 text-strandly-brown/40" />
                )
              ) : (
                <User className="h-8 w-8 text-strandly-brown/40" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display text-xl text-foreground truncate group-hover:text-strandly-brown transition-colors">
                {role === 'client' 
                  ? (booking.stylist?.name || 'Stylist')
                  : (booking.client_name || 'Client')
                }
              </h4>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={cn("text-[10px] font-medium leading-none px-2 py-0.5 border capitalize", getStatusColor(booking.status))}>
                  <span className="mr-1">{getStatusIcon(booking.status)}</span>
                  {getStatusLabel(booking.status)}
                </Badge>
                {booking.payment_status === 'paid' && (
                  <Badge className="bg-green-50 text-green-700 border-green-100 text-[10px] font-medium px-2 py-0.5">
                    Paid
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Date and Time Details */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-3 text-foreground/80">
              <div className="w-8 h-8 rounded-full bg-strandly-brown/5 flex items-center justify-center">
                <Calendar className="h-4 w-4 text-strandly-brown" />
              </div>
              <div>
                <p className="text-sm font-medium">{formatDate(booking.appointment_date)}</p>
                <div className="flex items-center gap-2 text-xs text-foreground/60">
                  <Clock className="h-3 w-3" />
                  <span>
                    {formatTime(booking.appointment_time)} 
                    {booking.end_time ? ` - ${formatTime(booking.end_time)}` : ` (${totalDuration} min)`}
                  </span>
                </div>
              </div>
            </div>

            {booking.stylist?.location_city && (
              <div className="flex items-center gap-3 text-foreground/80">
                <div className="w-8 h-8 rounded-full bg-strandly-brown/5 flex items-center justify-center">
                  <MapPin className="h-4 w-4 text-strandly-brown" />
                </div>
                <p className="text-sm">{booking.stylist.location_city}</p>
              </div>
            )}
          </div>

          {/* Financial Details */}
          <div className="flex flex-col items-end justify-between min-w-[120px]">
            <div className="text-right">
              <p className="text-2xl font-display text-foreground font-semibold">€{totalAmount.toFixed(2)}</p>
              <p className="text-[10px] text-foreground/40 mt-0.5 uppercase tracking-wider">Total Amount</p>
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 px-2 text-foreground/60 hover:text-strandly-brown hover:bg-strandly-brown/5"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? <ChevronUp className="h-4 w-4 mr-1" /> : <ChevronDown className="h-4 w-4 mr-1" />}
                Details
              </Button>
            </div>
          </div>
        </div>

        {/* Expanded Info Area (Services & Notes) */}
        {isExpanded && (
          <div className="px-5 pb-5 pt-2 border-t border-strandly-brown/10 bg-strandly-brown/[0.02] animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Service List */}
              <div className="space-y-3">
                <h5 className="text-xs font-semibold uppercase tracking-wider text-foreground/40">Services Booked</h5>
                <div className="space-y-2">
                  {booking.services.map((service, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm p-2 rounded-lg bg-white/50 border border-strandly-brown/5 shadow-sm">
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{service.name}</p>
                        <p className="text-[10px] text-foreground/50">{service.duration} mins • €{Number(service.price).toFixed(2)}</p>
                      </div>
                      <div className="text-strandly-brown font-semibold">€{Number(service.price).toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes and Meta */}
              <div className="space-y-5">
                {booking.notes && (
                  <div className="space-y-1.5">
                    <h5 className="text-xs font-semibold uppercase tracking-wider text-foreground/40">Notes</h5>
                    <div className="text-sm p-3 rounded-xl bg-orange-50/30 border border-orange-100 text-foreground/70 italic">
                      "{booking.notes}"
                    </div>
                  </div>
                )}
                
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-foreground/40">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold uppercase">Booking ID:</span>
                    <span>#{booking.id}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold uppercase">Method:</span>
                    <span className="capitalize">{booking.payment_method || 'Card'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold uppercase">Created:</span>
                    <span>{new Date(booking.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Final Actions Block */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-strandly-brown/5">
                  {role === 'client' && (
                    <>
                      {(booking.status === 'confirmed' || booking.status === 'pending') && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-9 px-4 rounded-xl border-strandly-brown/20 text-strandly-brown hover:bg-strandly-brown/5"
                          onClick={() => onReschedule?.(booking)}
                          disabled={isProcessing}
                        >
                          Reschedule
                        </Button>
                      )}
                      {(booking.status === 'confirmed' || booking.status === 'pending' || booking.status === 'pending_payment') && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-9 px-4 rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50"
                          onClick={() => onCancel?.(booking.id)}
                          disabled={isProcessing}
                        >
                          Cancel Appointment
                        </Button>
                      )}
                    </>
                  )}

                  {role === 'stylist' && (
                    <div className="flex gap-2">
                      {(booking.status === 'pending' || booking.status === 'pending_payment') && (
                        <Button 
                          size="sm" 
                          className="h-9 px-4 rounded-xl bg-strandly-brown text-white hover:bg-strandly-brown/90 shadow-sm"
                          onClick={() => onStatusUpdate?.(booking.id.toString(), 'confirmed')}
                          disabled={isProcessing}
                        >
                          Confirm
                        </Button>
                      )}
                      {booking.status === 'confirmed' && (
                        <Button 
                          size="sm" 
                          className="h-9 px-4 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                          onClick={() => onStatusUpdate?.(booking.id.toString(), 'completed')}
                          disabled={isProcessing}
                        >
                          Mark Complete
                        </Button>
                      )}
                      {(booking.status === 'confirmed' || booking.status === 'pending' || booking.status === 'pending_payment') && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-9 px-4 rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50"
                          onClick={() => onStatusUpdate?.(booking.id.toString(), 'cancelled')}
                          disabled={isProcessing}
                        >
                          Cancel Booking
                        </Button>
                      )}
                    </div>
                  )}

                  {booking.status === 'confirmed' && (
                    <AddToCalendarButton 
                      variant="outline"
                      size="sm"
                      className="h-9 px-4 rounded-xl border-strandly-brown/20 text-strandly-brown hover:bg-strandly-brown/5"
                      event={{
                        title: `Appointment with ${role === 'client' ? (booking.stylist?.name || 'Stylist') : (booking.client_name || 'Client')}`,
                        description: `Services: ${booking.services.map(s => s.name).join(', ')}\nNotes: ${booking.notes || 'None'}`,
                        startTime: `${booking.appointment_date} ${booking.appointment_time}`,
                        endTime: booking.end_time 
                          ? `${booking.appointment_date} ${booking.end_time}`
                          : format(addMinutes(new Date(`${booking.appointment_date}T${booking.appointment_time}`), totalDuration), 'yyyy-MM-dd HH:mm'),
                        location: booking.stylist?.location_city || 'Strandly Appointment'
                      }}
                    />
                  )}

                  {booking.receipt_url && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      asChild
                      className="h-9 px-4 rounded-xl text-foreground/40 hover:text-foreground"
                    >
                      <a href={booking.receipt_url} target="_blank" rel="noreferrer">
                        <CreditCard className="h-4 w-4 mr-2" />
                        Receipt
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
