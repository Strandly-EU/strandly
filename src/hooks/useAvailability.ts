/**
 * Hook for fetching stylist availability and generating time slots
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createDirectus, rest, readItems, staticToken } from '@directus/sdk';
import { logger } from '@/utils/logger';
import { generateTimeSlots, TimeSlot } from '@/utils/availability';
import { format } from 'date-fns';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || '';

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
      try {
        // Try 'stylists' first (most common)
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
          // Fallback to 'stylist_profiles' if 'stylists' doesn't exist
          logger.debug('Trying stylist_profiles collection...');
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
          logger.warn(`Stylist with ID ${stylistId} not found in stylists or stylist_profiles collections`);
          throw new Error(`Stylist not found. Please check if the stylist ID (${stylistId}) is correct.`);
        }

        return stylists[0];
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch stylist availability';
        logger.error('Error fetching stylist availability:', err);
        throw new Error(errorMessage);
      }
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
            fields: ['appointment_time', 'end_time'],
          })
        );

        return (existingBookings || []) as Array<{ appointment_time: string; end_time?: string }>;
      } catch (err) {
        logger.error('Error fetching bookings:', err);
        // Don't throw - return empty array if bookings can't be fetched
        return [] as Array<{ appointment_time: string; end_time?: string }>;
      }
    },
    enabled: !!stylistId && !!dateString && !isNaN(date.getTime()), // Only run if date is valid
    staleTime: 1 * 60 * 1000, // Cache for 1 minute (bookings change more frequently)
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
    error: error || (bookingsError instanceof Error ? bookingsError.message : null)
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
    const existingBookings: Array<{ appointment_time: string; end_time?: string }> = await directus.request(
      readItems('bookings', {
        filter: {
          stylist_id: { _eq: typeof stylistId === 'string' ? parseInt(stylistId) : stylistId },
          appointment_date: { _eq: dateString },
          status: { _nin: ['cancelled', 'completed'] }
        },
        fields: ['appointment_time', 'end_time'],
      })
    ).catch(() => []) as Array<{ appointment_time: string; end_time?: string }>; // Return empty array if bookings can't be fetched

    // Generate time slots
    return generateTimeSlots(
      date,
      stylist.availability,
      existingBookings,
      slotDuration,
      serviceDuration
    );
  } catch (error) {
    logger.error('Error checking availability:', error);
    throw error;
  }
}

