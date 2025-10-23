import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  Clock, 
  XCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';

interface AvailabilitySlot {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  type: 'available' | 'unavailable' | 'break';
  title?: string;
  notes?: string;
}

interface TimeSlot {
  time: string;
  available: boolean;
  slot_info?: {
    title?: string;
    notes?: string;
  };
}

interface StylistAvailabilityProps {
  stylistId: number;
  selectedDate?: string;
  onTimeSlotSelect?: (time: string) => void;
  selectedTime?: string;
  serviceDuration?: number; // in minutes
}

const StylistAvailability: React.FC<StylistAvailabilityProps> = ({
  stylistId,
  selectedDate,
  onTimeSlotSelect,
  selectedTime,
  serviceDuration = 60
}) => {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(selectedDate || new Date().toISOString().split('T')[0]);

  // Load availability for the selected date
  const loadAvailability = async (date: string) => {
    if (!stylistId) return;

    setLoading(true);
    setError(null);

    try {
      // First check if the stylist has any availability set for this date
      const availabilityResponse = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_availability?filter[stylist_id][_eq]=${stylistId}&filter[date][_eq]=${date}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!availabilityResponse.ok) {
        throw new Error(`Failed to check availability: ${availabilityResponse.statusText}`);
      }

      const availabilityData = await availabilityResponse.json();
      const daySlots = availabilityData.data || [];

      // Check if the day is completely unavailable
      const isUnavailable = daySlots.length > 0 && daySlots.every((slot: AvailabilitySlot) => 
        slot.type === 'unavailable' || slot.type === 'break'
      );

      if (isUnavailable) {
        setTimeSlots([]);
        setError('This date is not available for booking');
        return;
      }

      // If no availability is set for this date, show error
      if (daySlots.length === 0) {
        setTimeSlots([]);
        setError('No availability set for this date');
        return;
      }

      // Get available time slots
      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/api/availability/${stylistId}/slots/${date}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to load availability: ${response.statusText}`);
      }

      const data = await response.json();
      setTimeSlots(data.data.available_slots || []);
    } catch (err) {
      console.error('Error loading availability:', err);
      setError(err instanceof Error ? err.message : 'Failed to load availability');
    } finally {
      setLoading(false);
    }
  };

  // Load availability when date changes
  useEffect(() => {
    if (currentDate) {
      loadAvailability(currentDate);
    }
  }, [currentDate, stylistId]);

  // Update current date when selectedDate prop changes
  useEffect(() => {
    if (selectedDate) {
      setCurrentDate(selectedDate);
    }
  }, [selectedDate]);

  // Format time for display
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  // Check if a time slot is suitable for the service duration
  const isSlotSuitable = (time: string) => {
    if (!serviceDuration) return true;
    
    const [hours, minutes] = time.split(':').map(Number);
    const slotStartMinutes = hours * 60 + minutes;
    const slotEndMinutes = slotStartMinutes + serviceDuration;
    
    // Check if the slot would end within business hours (assuming 9 AM - 6 PM)
    const endHour = Math.floor(slotEndMinutes / 60);
    return endHour <= 18; // 6 PM
  };

  // Get available slots for the current date
  const availableSlots = timeSlots.filter(slot => 
    slot.available && isSlotSuitable(slot.time)
  );

  // Group slots by time periods
  const morningSlots = availableSlots.filter(slot => {
    const hour = parseInt(slot.time.split(':')[0]);
    return hour >= 9 && hour < 12;
  });

  const afternoonSlots = availableSlots.filter(slot => {
    const hour = parseInt(slot.time.split(':')[0]);
    return hour >= 12 && hour < 17;
  });

  const eveningSlots = availableSlots.filter(slot => {
    const hour = parseInt(slot.time.split(':')[0]);
    return hour >= 17 && hour < 19;
  });

  if (loading) {
    return (
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin text-strandly-brown mx-auto mb-4" />
              <p className="text-muted-foreground">Loading availability...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    const isUnavailableError = error.includes('not available for booking');
    const isNoAvailabilityError = error.includes('No availability set');
    
    return (
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-6">
          <div className="text-center py-8">
            {isUnavailableError ? (
              <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            ) : isNoAvailabilityError ? (
              <AlertCircle className="w-12 h-12 text-strandly-brown/60 mx-auto mb-4" />
            ) : (
              <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            )}
            <h3 className="text-lg font-display text-foreground mb-2">
              {isUnavailableError ? 'Date Not Available' : 
               isNoAvailabilityError ? 'No Availability Set' : 
               'Unable to Load Availability'}
            </h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            {!isUnavailableError && !isNoAvailabilityError && (
              <Button
                onClick={() => loadAvailability(currentDate)}
                variant="outline"
                size="sm"
              >
                Try Again
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (availableSlots.length === 0) {
    return (
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardContent className="p-6">
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-display text-foreground mb-2">No Available Times</h3>
            <p className="text-muted-foreground">
              {currentDate === new Date().toISOString().split('T')[0] 
                ? 'No available times for today. Please try another date.'
                : `No available times for ${new Date(currentDate).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}. Please try another date.`
              }
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-background border-strandly-brown/30 shadow-warm">
      <CardHeader>
        <CardTitle className="text-xl font-display text-foreground flex items-center gap-2">
          <Calendar className="w-5 h-5 text-strandly-brown" />
          Available Times
        </CardTitle>
        <p className="text-muted-foreground">
          {new Date(currentDate).toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Morning Slots */}
        {morningSlots.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Morning
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {morningSlots.map((slot) => (
                <Button
                  key={slot.time}
                  onClick={() => onTimeSlotSelect?.(slot.time)}
                  variant={selectedTime === slot.time ? "default" : "outline"}
                  size="sm"
                  className={`
                    ${selectedTime === slot.time 
                      ? 'bg-strandly-brown text-white hover:bg-strandly-brown/90' 
                      : 'hover:bg-strandly-brown/10'
                    }
                  `}
                >
                  {formatTime(slot.time)}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Afternoon Slots */}
        {afternoonSlots.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Afternoon
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {afternoonSlots.map((slot) => (
                <Button
                  key={slot.time}
                  onClick={() => onTimeSlotSelect?.(slot.time)}
                  variant={selectedTime === slot.time ? "default" : "outline"}
                  size="sm"
                  className={`
                    ${selectedTime === slot.time 
                      ? 'bg-strandly-brown text-white hover:bg-strandly-brown/90' 
                      : 'hover:bg-strandly-brown/10'
                    }
                  `}
                >
                  {formatTime(slot.time)}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Evening Slots */}
        {eveningSlots.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Evening
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {eveningSlots.map((slot) => (
                <Button
                  key={slot.time}
                  onClick={() => onTimeSlotSelect?.(slot.time)}
                  variant={selectedTime === slot.time ? "default" : "outline"}
                  size="sm"
                  className={`
                    ${selectedTime === slot.time 
                      ? 'bg-strandly-brown text-white hover:bg-strandly-brown/90' 
                      : 'hover:bg-strandly-brown/10'
                    }
                  `}
                >
                  {formatTime(slot.time)}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Service Duration Info */}
        {serviceDuration && serviceDuration > 30 && (
          <div className="mt-4 p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <AlertCircle className="w-4 h-4" />
              <span>
                Service duration: {serviceDuration} minutes. 
                Selected times show when your appointment will start.
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default StylistAvailability;
