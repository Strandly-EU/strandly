import { logger } from '@/utils/logger';

export interface AvailabilityDay {
  open: string; // HH:mm format
  close: string; // HH:mm format
  closed: boolean;
}

export interface StylistAvailability {
  [key: string]: AvailabilityDay; // key is day name: 'monday', 'tuesday', etc.
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

/**
 * Generate time slots for a given date based on stylist availability
 * @param date - The date to generate slots for
 * @param availability - The stylist's availability object
 * @param intervalMinutes - Time interval between slots (default: 30)
 * @param existingBookings - Array of existing booking times for the date (optional)
 * @returns Array of time slots
 */
export function generateTimeSlots(
  date: Date,
  availability: StylistAvailability | null | undefined,
  intervalMinutes: number = 30,
  existingBookings: string[] = []
): TimeSlot[] {
  if (!availability) {
    logger.warn('⚠️ No availability data provided, returning empty slots');
    return [];
  }

  // Get day name (monday, tuesday, etc.) - Directus uses lowercase day names
  // toLocaleDateString returns capitalized, so we need to lowercase it
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayIndex = date.getDay();
  const dayName = dayNames[dayIndex];
  
  // Also check for capitalized versions and other common formats
  const dayAvailability = availability[dayName] || 
                          availability[dayName.charAt(0).toUpperCase() + dayName.slice(1)] ||
                          availability[dayNames[dayIndex].toUpperCase()];

  if (!dayAvailability) {
    logger.warn(`⚠️ No availability for ${dayName}`);
    return [];
  }

  if (dayAvailability.closed) {
    logger.debug(`📅 ${dayName} is marked as closed`);
    return [];
  }

  // Parse open and close times
  const [openHour, openMinute] = dayAvailability.open.split(':').map(Number);
  const [closeHour, closeMinute] = dayAvailability.close.split(':').map(Number);

  const openTime = new Date(date);
  openTime.setHours(openHour, openMinute, 0, 0);

  const closeTime = new Date(date);
  closeTime.setHours(closeHour, closeMinute, 0, 0);

  // Don't generate slots for past times
  const now = new Date();
  const startTime = openTime < now ? now : openTime;

  if (startTime >= closeTime) {
    logger.debug('⚠️ Start time is after close time or in the past');
    return [];
  }

  // Generate time slots
  const slots: TimeSlot[] = [];
  const currentTime = new Date(startTime);

  while (currentTime < closeTime) {
    const timeString = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
    
    // Check if this slot is already booked
    const isBooked = existingBookings.includes(timeString);
    
    slots.push({
      time: timeString,
      available: !isBooked
    });

    // Move to next slot
    currentTime.setMinutes(currentTime.getMinutes() + intervalMinutes);
  }

  logger.debug(`✅ Generated ${slots.length} time slots for ${dayName}`, {
    open: dayAvailability.open,
    close: dayAvailability.close,
    slots: slots.length,
    available: slots.filter(s => s.available).length
  });

  return slots;
}

/**
 * Get default availability if stylist has none set
 * Returns standard business hours (9 AM - 5 PM) for all days
 */
export function getDefaultAvailability(): StylistAvailability {
  return {
    monday: { open: '09:00', close: '17:00', closed: false },
    tuesday: { open: '09:00', close: '17:00', closed: false },
    wednesday: { open: '09:00', close: '17:00', closed: false },
    thursday: { open: '09:00', close: '17:00', closed: false },
    friday: { open: '09:00', close: '17:00', closed: false },
    saturday: { open: '09:00', close: '17:00', closed: false },
    sunday: { open: '09:00', close: '17:00', closed: false }
  };
}

/**
 * Parse availability from various formats
 * Handles JSON strings, objects, and different field names
 */
export function parseAvailability(availability: any): StylistAvailability | null {
  if (!availability) {
    return null;
  }

  // If it's a string, try to parse it
  if (typeof availability === 'string') {
    try {
      availability = JSON.parse(availability);
    } catch (e) {
      logger.warn('⚠️ Failed to parse availability string:', e);
      return null;
    }
  }

  // If it's already an object, validate it
  if (typeof availability === 'object') {
    // Check if it has the expected structure
    const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const hasValidStructure = dayNames.some(day => 
      availability[day] && 
      typeof availability[day].open === 'string' && 
      typeof availability[day].close === 'string'
    );

    if (hasValidStructure) {
      return availability as StylistAvailability;
    }

    // Try to normalize the structure
    const normalized: StylistAvailability = {};
    dayNames.forEach(day => {
      if (availability[day]) {
        normalized[day] = {
          open: availability[day].open || '09:00',
          close: availability[day].close || '17:00',
          closed: availability[day].closed || false
        };
      } else {
        normalized[day] = {
          open: '09:00',
          close: '17:00',
          closed: false
        };
      }
    });

    return normalized;
  }

  return null;
}

