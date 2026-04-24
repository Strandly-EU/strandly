/**
 * Hook for fetching stylist availability and generating time slots
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createDirectus, rest, readItems, staticToken } from '@directus/sdk';
import { logger } from '@/utils/logger';
import { generateTimeSlots, TimeSlot } from '@/utils/availability';
import { format, differenceInMinutes } from 'date-fns';

const getDirectusUrl = () => {
  // In development, use the proxy to avoid CORS issues
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    return `${window.location.origin}/api`;
  }
  // In production, use the environment variable or fallback
  return import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || 'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW';

const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

interface AvailabilityParams {
  stylistId: string | number;
  date: Date;
  serviceDuration?: number; // Duration in minutes
  slotDuration?: number; // Slot interval in minutes (default: 30)
}

interface AvailabilityResult {
  timeSlots: TimeSlot[];
  loading: boolean;
  error: string | null;
  stylistData?: any;
}

/**
 * Fetch stylist availability and existing bookings for a specific date
 */
export function useAvailability({
  stylistId,
  date,
  serviceDuration = 60,
  slotDuration = 30
}: AvailabilityParams): AvailabilityResult {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [error, setError] = useState<string | null>(null);

  const dateString = format(date, 'yyyy-MM-dd');

  // Fetch stylist data with availability
  // Try both 'stylists' and 'stylist_profiles' collection names
  const { data: stylistData, isLoading: isLoadingStylist, error: stylistError } = useQuery({
    queryKey: ['stylist-availability', stylistId],
    queryFn: async () => {
      const id = typeof stylistId === 'string' ? parseInt(stylistId, 10) : stylistId;
      if (isNaN(id)) {
        throw new Error(`Invalid stylist ID: ${stylistId}`);
      }

      const collectionsToTry = ['stylist_profiles', 'stylists', 'user_profiles'];
      
      for (const collection of collectionsToTry) {
        try {
          const items = await directus.request(
            readItems(collection as any, {
              filter: { id: { _eq: id } },
              fields: ['id', 'availability'],
              limit: 1
            })
          );

          if (items && items.length > 0) {
            logger.debug(`Found stylist with ID ${id} in collection: ${collection}`);
            return items[0];
          }
        } catch (error) {
          logger.debug(`Could not query collection ${collection}:`, error);
        }
      }

      // If stylist is not found in any collection
      logger.warn(`Stylist with ID ${id} not found in any of the collections: ${collectionsToTry.join(', ')}`);
      throw new Error(`Stylist not found. Please check if the stylist ID (${id}) is correct.`);
    },
    enabled: !!stylistId && !isNaN(date.getTime()), // Only run if stylistId and valid date
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: false, // Disable retries to prevent excessive API calls when stylist doesn't exist
    retryOnMount: false, // Don't retry on mount
  });

  // Fetch existing bookings for the date
  const { data: bookings, isLoading: isLoadingBookings, error: bookingsError } = useQuery({
    queryKey: ['bookings', stylistId, dateString],
    queryFn: async () => {
      try {
        const existingBookings = await directus.request(
          readItems('bookings', {
            filter: {
              stylist_id: { _eq: typeof stylistId === 'string' ? parseInt(stylistId) : stylistId },
              appointment_date: { _eq: dateString },
              status: { _nin: ['cancelled', 'completed'] } // Only count active bookings
            },
            fields: ['appointment_time', 'end_time', 'status', 'date_created'],
          })
        );

        if (!existingBookings) return [];

        // Filter out expired "pending_payment" holds (older than 15 minutes)
        const validBookings = existingBookings.filter((b: any) => {
          if (b.status === 'pending_payment' && b.date_created) {
            const minutesSinceCreation = differenceInMinutes(new Date(), new Date(b.date_created));
            if (minutesSinceCreation > 15) {
              return false; // Expired hold, don't count it as conflicting
            }
          }
          return true;
        });

        return validBookings as Array<{ appointment_time: string; end_time?: string; status?: string; date_created?: string }>;
      } catch (err) {
        logger.error('Error fetching bookings:', err);
        // Don't throw - return empty array if bookings can't be fetched
        return [] as Array<{ appointment_time: string; end_time?: string }>;
      }
    },
    enabled: !!stylistId && !!dateString && !isNaN(date.getTime()), // Only run if date is valid
    staleTime: 1 * 60 * 1000, // Cache for 1 minute
    refetchInterval: 10000,   // Real-time polling every 10 seconds to catch new bookings instantly
  });

  // Generate time slots when data is available
  useEffect(() => {
    if (isLoadingStylist || isLoadingBookings) {
      setTimeSlots([]);
      setError(null);
      return;
    }

    if (stylistError) {
      setError(stylistError instanceof Error ? stylistError.message : 'Failed to fetch availability');
      setTimeSlots([]);
      return;
    }

    if (!stylistData) {
      setTimeSlots([]);
      setError(null);
      return;
    }

    try {
      const availability = stylistData.availability;
      const existingBookings = bookings || [];

      const slots = generateTimeSlots(
        date,
        availability,
        existingBookings,
        slotDuration,
        serviceDuration
      );

      setTimeSlots(slots);
      setError(null);
    } catch (err) {
      logger.error('Error generating time slots:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate time slots');
      setTimeSlots([]);
    }
  }, [stylistData, bookings, date, serviceDuration, slotDuration, isLoadingStylist, isLoadingBookings, stylistError]);

  return {
    timeSlots,
    loading: isLoadingStylist || isLoadingBookings,
    error: error || (bookingsError instanceof Error ? bookingsError.message : null),
    stylistData
  };
}

/**
 * Standalone function to check availability (for use outside React components)
 */
export async function checkAvailability({
  stylistId,
  date,
  serviceDuration = 60,
  slotDuration = 30
}: AvailabilityParams): Promise<TimeSlot[]> {
  try {
    // Fetch stylist - try both collection names
    let stylists;
    try {
      stylists = await directus.request(
        readItems('stylists', {
          filter: {
            id: { _eq: typeof stylistId === 'string' ? parseInt(stylistId) : stylistId }
          },
          fields: ['id', 'availability'],
          limit: 1
        })
      );
    } catch (err) {
      // Fallback to 'stylist_profiles'
      stylists = await directus.request(
        readItems('stylist_profiles', {
          filter: {
            id: { _eq: typeof stylistId === 'string' ? parseInt(stylistId) : stylistId }
          },
          fields: ['id', 'availability'],
          limit: 1
        })
      );
    }

    if (!stylists || stylists.length === 0) {
      throw new Error('Stylist not found');
    }

    const stylist = stylists[0];
    const dateString = format(date, 'yyyy-MM-dd');

    // Fetch existing bookings
    const existingBookingsRequest = await directus.request(
      readItems('bookings', {
        filter: {
          stylist_id: { _eq: typeof stylistId === 'string' ? parseInt(stylistId) : stylistId },
          appointment_date: { _eq: dateString },
          status: { _nin: ['cancelled', 'completed'] }
        },
        fields: ['appointment_time', 'end_time', 'status', 'date_created'],
      })
    ).catch(() => []); // Return empty array if bookings can't be fetched
    
    const existingBookings = existingBookingsRequest as Array<{ appointment_time: string; end_time?: string; status?: string; date_created?: string }>;

    // Filter out expired "pending_payment" holds
    const validBookings = (existingBookings as any[]).filter(b => {
      if (b.status === 'pending_payment' && b.date_created) {
        const minutesSinceCreation = differenceInMinutes(new Date(), new Date(b.date_created));
        if (minutesSinceCreation > 15) return false;
      }
      return true;
    });

    // Generate time slots
    return generateTimeSlots(
      date,
      stylist.availability,
      validBookings,
      slotDuration,
      serviceDuration
    );
  } catch (error) {
    logger.error('Error checking availability:', error);
    throw error;
  }
}

