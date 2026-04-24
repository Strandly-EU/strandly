/**
 * RescheduleBookingModal Component
 * Allows users to reschedule existing bookings with availability checking
 */

import { logger } from '@/utils/logger';
import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useAvailability } from '@/hooks/useAvailability';
import { format } from 'date-fns';
import type { Booking } from '@/hooks/useBookings';
import { isDateAvailable } from '@/utils/availability';

export interface RescheduleBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReschedule: (bookingId: number, newDate: string, newTime: string) => Promise<void>;
  booking: Booking | null;
}

export const RescheduleBookingModal: React.FC<RescheduleBookingModalProps> = ({
  isOpen,
  onClose,
  onReschedule,
  booking
}) => {
  const toastNotifications = useToastSimple();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [isProcessing, setIsProcessing] = useState(false);

  // Calculate total service duration
  const totalServiceDuration = useMemo(() => {
    if (!booking?.services || booking.services.length === 0) {
      return 60;
    }
    return booking.services.reduce((total, service) => {
      return total + (service.duration || 60);
    }, 0);
  }, [booking]);

  // Fetch availability for the selected date
  const { timeSlots: availableTimeSlots, loading: loadingAvailability, error: availabilityError, stylistData } = useAvailability({
    stylistId: booking?.stylist?.id || 0,
    date: selectedDate,
    serviceDuration: totalServiceDuration,
    slotDuration: 30
  });

  // Reset selected time when date changes
  useEffect(() => {
    setSelectedTime('');
  }, [selectedDate]);

  // Initialize with booking's current date/time when modal opens
  useEffect(() => {
    if (isOpen && booking) {
      const currentDate = new Date(booking.appointment_date);
      setSelectedDate(currentDate);
      setSelectedTime(booking.appointment_time);
      setCurrentMonth(currentDate);
    }
  }, [isOpen, booking]);

  const handleReschedule = async () => {
    if (!booking) return;

    if (!selectedTime) {
      toastNotifications.showValidationError("Time", "Please select a new time slot.");
      return;
    }

    try {
      setIsProcessing(true);
      const newDate = format(selectedDate, 'yyyy-MM-dd');
      await onReschedule(booking.id, newDate, selectedTime);
      toastNotifications.showBookingSuccess('Booking rescheduled successfully!');
      onClose();
    } catch (error) {
      logger.error('Error rescheduling booking:', error);
      toastNotifications.showBookingError(
        error instanceof Error 
          ? error.message 
          : 'Failed to reschedule booking. Please try again.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (date: Date) => {
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return "TODAY";
    }
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric' 
    }).toUpperCase();
  };

  const getDayOfWeek = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  };

  // Generate calendar days for the current month
  const getCalendarDays = (month: Date) => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days: Array<{ date: Date; isCurrentMonth: boolean; isBlocked?: boolean }> = [];
    
    // Add previous month's trailing days
    const prevMonth = new Date(year, monthIndex - 1, 0);
    const prevMonthDays = prevMonth.getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, monthIndex - 1, prevMonthDays - i),
        isCurrentMonth: false
      });
    }
    
    // Add current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, monthIndex, day);
      const isBlocked = stylistData ? !isDateAvailable(date, stylistData.availability) : false;
      days.push({
        date,
        isCurrentMonth: true,
        isBlocked
      });
    }
    
    // Add next month's leading days
    const remainingDays = 42 - days.length; // 6 rows × 7 days
    for (let day = 1; day <= remainingDays; day++) {
      days.push({
        date: new Date(year, monthIndex + 1, day),
        isCurrentMonth: false
      });
    }
    
    return days;
  };

  const calendarDays = getCalendarDays(currentMonth);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!booking) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-background border-[#6B3F1D]/30">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display font-bold text-cocoa-brown">
            Reschedule Booking
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Current Booking Info */}
          <div className="bg-[#e7cfb1]/50 rounded-lg p-4 border border-[#6B3F1D]/20">
            <h3 className="text-sm font-display font-semibold text-cocoa-brown mb-2">Current Appointment</h3>
            <div className="flex items-center gap-2 text-sm text-cocoa-brown/80">
              <CalendarIcon className="w-4 h-4" />
              <span>
                {format(new Date(booking.appointment_date), 'EEEE, MMMM d, yyyy')} at {booking.appointment_time}
              </span>
            </div>
          </div>

          {/* Date Selection */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-semibold text-cocoa-brown">
                Select New Date
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                  className="text-cocoa-brown border-cocoa-brown/30"
                >
                  ←
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date())}
                  className="text-cocoa-brown border-cocoa-brown/30"
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                  className="text-cocoa-brown border-cocoa-brown/30"
                >
                  →
                </Button>
              </div>
            </div>

            <div className="mb-4">
              <div className="text-center text-lg font-display font-semibold text-cocoa-brown mb-2">
                {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase()}
              </div>
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => (
                  <div key={day} className="text-center text-xs font-body text-cocoa-brown/60 py-2">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((dayInfo, idx) => {
                  const isToday = dayInfo.date.toDateString() === today.toDateString();
                  const isSelected = dayInfo.date.toDateString() === selectedDate.toDateString();
                  const isPast = dayInfo.date < today && !isToday;
                  const disabled = isPast || !dayInfo.isCurrentMonth || dayInfo.isBlocked;
                  
                  return (
                    <button
                      key={idx}
                      onClick={() => !disabled && dayInfo.isCurrentMonth && setSelectedDate(dayInfo.date)}
                      disabled={disabled}
                      className={cn(
                        "aspect-square text-sm font-body rounded-lg transition-colors",
                        !dayInfo.isCurrentMonth && "text-cocoa-brown/20",
                        disabled && dayInfo.isCurrentMonth && "text-cocoa-brown/30 cursor-not-allowed",
                        dayInfo.isBlocked && "bg-gray-50 opacity-50",
                        isToday && !isSelected && "bg-cocoa-brown/10 text-cocoa-brown font-semibold",
                        isSelected && "bg-cocoa-brown text-warm-beige font-semibold",
                        !isSelected && !disabled && dayInfo.isCurrentMonth && "hover:bg-cocoa-brown/10 text-cocoa-brown"
                      )}
                    >
                      {dayInfo.date.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Date Display */}
            <div className="flex items-center gap-4 mb-4">
              <div className="text-2xl font-display font-bold text-cocoa-brown">
                {formatDate(selectedDate)}
              </div>
              <div className="text-lg font-body text-cocoa-brown/70">
                {getDayOfWeek(selectedDate)}
              </div>
            </div>
          </div>

          {/* Time Selection */}
          <div>
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Select New Time
            </h3>
            <div className="space-y-4">
              {loadingAvailability ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-cocoa-brown mr-2" />
                  <span className="text-cocoa-brown">Checking availability...</span>
                </div>
              ) : availabilityError ? (
                <div className="text-center py-8">
                  <Clock className="h-8 w-8 text-cocoa-brown/30 mx-auto mb-2" />
                  <p className="text-cocoa-brown/70">Error loading availability</p>
                  <p className="text-sm text-cocoa-brown/50">{availabilityError}</p>
                </div>
              ) : availableTimeSlots.length > 0 ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-cocoa-brown/30 scrollbar-track-transparent">
                  {availableTimeSlots.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => slot.available && setSelectedTime(slot.time)}
                      disabled={!slot.available}
                      className={cn(
                        "w-full px-3 py-2 text-sm font-body rounded-lg border transition-colors",
                        !slot.available 
                          ? "bg-red-500/10 text-red-500/60 border-red-500/50 cursor-not-allowed"
                          : selectedTime === slot.time
                            ? "bg-cocoa-brown text-warm-beige border-cocoa-brown"
                            : "bg-warm-white text-cocoa-brown border-cocoa-brown/30 hover:border-cocoa-brown hover:bg-cocoa-brown/5"
                      )}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-8 w-8 text-cocoa-brown/30 mx-auto mb-2" />
                  <p className="text-cocoa-brown/70">No available time slots for this date</p>
                  <p className="text-sm text-cocoa-brown/50">Please select a different date</p>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-cocoa-brown/30 text-cocoa-brown"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReschedule}
              disabled={!selectedTime || isProcessing}
              className="flex-1 bg-cocoa-brown hover:bg-cocoa-brown/90 text-warm-beige font-body py-3 disabled:bg-cocoa-brown/50"
            >
              {isProcessing ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Rescheduling...</span>
                </div>
              ) : (
                'Confirm Reschedule'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

