/**
 * Availability utility functions for generating time slots
 * based on stylist availability and existing bookings
 */

import { format, addMinutes, parse, isBefore, isAfter, setHours, setMinutes } from 'date-fns';

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface DayAvailability {
  open: string;
  close: string;
  closed: boolean;
}

export interface AvailabilityOverride {
  open: string;
  close: string;
  closed: boolean;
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
  existingBookings: Array<{ appointment_time: string; end_time?: string }> = [],
  slotDuration: number = 30,
  serviceDuration: number = 60
): TimeSlot[] {
  // Parse availability if it's a string
  let parsedAvailability: StylistAvailability = {};
  if (typeof availability === 'string') {
    try {
      parsedAvailability = JSON.parse(availability);
    } catch (e) {
      console.error('Failed to parse availability:', e);
      return [];
    }
  } else if (availability && typeof availability === 'object') {
    parsedAvailability = availability as StylistAvailability;
  } else {
    return [];
  }

  // Check for date-specific override
  const dateString = format(date, 'yyyy-MM-dd');
  let dayAvailability: DayAvailability | AvailabilityOverride | undefined;

  if (parsedAvailability.overrides && parsedAvailability.overrides[dateString]) {
    dayAvailability = parsedAvailability.overrides[dateString];
  } else {
    // Fallback to weekly schedule
    const dayOfWeek = date.getDay();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[dayOfWeek];
    dayAvailability = parsedAvailability[dayName];
  }

  if (!dayAvailability || dayAvailability.closed) {
    return [];
  }

  const { open, close } = dayAvailability;
  if (!open || !close) {
    return [];
  }

  // Parse open and close times
  const [openHour, openMin] = open.split(':').map(Number);
  const [closeHour, closeMin] = close.split(':').map(Number);

  // Create date objects for the start and end of the day
  const dayStart = setMinutes(setHours(date, openHour), openMin);
  const dayEnd = setMinutes(setHours(date, closeHour), closeMin);

  // Generate all possible slots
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
    const isBooked = existingBookings.some(booking => {
      const bookingStart = parse(booking.appointment_time, 'HH:mm', date);
      const bookingEnd = booking.end_time
        ? parse(booking.end_time, 'HH:mm', date)
        : addMinutes(bookingStart, serviceDuration);

      // Check for overlap: slot starts before booking ends AND slot ends after booking starts
      return (
        isBefore(currentTime, bookingEnd) &&
        isAfter(slotEndTime, bookingStart)
      );
    });

    slots.push({
      time: timeString,
      available: !isBooked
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

