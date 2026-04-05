/**
 * Availability utility functions for generating time slots
 * based on stylist availability and existing bookings
 */

import { format, addMinutes, parse, isBefore, isAfter, setHours, setMinutes } from 'date-fns';

export interface TimeSlot {
  time: string;
  available: boolean;
  occupiedUntil?: string;
  conflictType?: 'booked' | 'break';
}

export interface DayAvailability {
  open: string;
  close: string;
  closed: boolean;
}

export interface BlockedPeriod {
  start: string; // "HH:mm"
  end: string;   // "HH:mm"
}

export interface AvailabilityOverride {
  open: string;
  close: string;
  closed: boolean;
  blockedPeriods?: BlockedPeriod[];
}

export interface StylistAvailability {
  monday?: DayAvailability;
  tuesday?: DayAvailability;
  wednesday?: DayAvailability;
  thursday?: DayAvailability;
  friday?: DayAvailability;
  saturday?: DayAvailability;
  sunday?: DayAvailability;
  overrides?: {
    [date: string]: AvailabilityOverride;
  };
  [key: string]: any;
}

/**
 * Generate time slots for a given date based on stylist availability
 * @param date - The date to generate slots for
 * @param availability - Stylist's weekly availability
 * @param existingBookings - Array of existing bookings with appointment_time and end_time
 * @param slotDuration - Duration of each slot in minutes (default: 30)
 * @param serviceDuration - Duration of the service in minutes (default: 60)
 * @returns Array of available time slots
 */
export function generateTimeSlots(
  date: Date,
  availability: StylistAvailability | string | null | undefined,
  existingBookings: any[] = [],
  slotDuration = 30,
  serviceDuration = 60
): TimeSlot[] {
  if (!availability) return [];

  // Parse availability if it's a string
  const availObj = typeof availability === 'string' ? JSON.parse(availability) : availability;

  const dayName = format(date, 'EEEE').toLowerCase();
  const dateStr = format(date, 'yyyy-MM-dd');

  // Check for date-specific override first
  const override = availObj.overrides?.[dateStr];
  let dayConfig: DayAvailability | AvailabilityOverride | undefined;

  if (override) {
    // Use override if present
    dayConfig = override;
  } else {
    // Fallback to weekly schedule
    dayConfig = availObj[dayName];
  }

  if (!dayConfig || dayConfig.closed) {
    return [];
  }

  const { open, close } = dayConfig;
  if (!open || !close) {
    return [];
  }

  // Parse open and close times
  const [openHour, openMin] = open.split(':').map(Number);
  const [closeHour, closeMin] = close.split(':').map(Number);

  // Create date objects for the start and end of the day
  const dayStart = setMinutes(setHours(date, openHour), openMin);
  const dayEnd = setMinutes(setHours(date, closeHour), closeMin);

  const slots: TimeSlot[] = [];
  let currentTime = dayStart;

  while (isBefore(currentTime, dayEnd)) {
    // Calculate end time for this slot (start + service duration)
    const slotEndTime = addMinutes(currentTime, serviceDuration);

    // Check if this slot fits within the day's availability
    if (isAfter(slotEndTime, dayEnd)) {
      break; // No more slots can fit
    }

    // Format time as HH:mm
    const timeString = format(currentTime, 'HH:mm');

    // Check if this slot conflicts with existing bookings
    let maxEndTime: Date | null = null;

    const isBooked = existingBookings.some(booking => {
      const bookingStart = parse(booking.appointment_time, 'HH:mm', date);
      const bookingEnd = booking.end_time
        ? parse(booking.end_time, 'HH:mm', date)
        : addMinutes(bookingStart, serviceDuration);

      // Check for overlap: slot starts before booking ends AND slot ends after booking starts
      const hasOverlap = isBefore(currentTime, bookingEnd) && isAfter(slotEndTime, bookingStart);
      
      if (hasOverlap) {
        if (!maxEndTime || isAfter(bookingEnd, maxEndTime)) {
          maxEndTime = bookingEnd;
        }
      }
      return hasOverlap;
    });

    slots.push({
      time: timeString,
      available: !isBooked,
      occupiedUntil: maxEndTime ? format(maxEndTime, 'HH:mm') : undefined,
      conflictType: isBooked ? 'booked' : undefined
    });

    // Move to next slot
    currentTime = addMinutes(currentTime, slotDuration);
  }

  return slots;
}

/**
 * Get day name from date
 */
export function getDayName(date: Date): string {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  return dayNames[date.getDay()];
}

/**
 * Check if a date is available for booking
 */
export function isDateAvailable(date: Date, availability: StylistAvailability | string | null | undefined): boolean {
  let parsedAvailability: StylistAvailability = {};
  if (typeof availability === 'string') {
    try {
      parsedAvailability = JSON.parse(availability);
    } catch (e) {
      return false;
    }
  } else if (availability && typeof availability === 'object') {
    parsedAvailability = availability as StylistAvailability;
  } else {
    return false;
  }

  // Check for date-specific override
  const dateString = format(date, 'yyyy-MM-dd');
  if (parsedAvailability.overrides && parsedAvailability.overrides[dateString]) {
    const override = parsedAvailability.overrides[dateString];
    return !!(override && !override.closed && override.open && override.close);
  }

  // Fallback to weekly schedule
  const dayName = getDayName(date);
  const dayAvailability = parsedAvailability[dayName];
  return !!(dayAvailability && !dayAvailability.closed && dayAvailability.open && dayAvailability.close);
}

