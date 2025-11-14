/**
 * Booking API utilities
 * Handles booking creation using Directus SDK
 */

import { createDirectus, rest, staticToken, readItems, createItem } from '@directus/sdk';
import { logger } from '@/utils/logger';
import { addMinutes, format } from 'date-fns';
import type { CreateBookingData } from '@/hooks/useBookings';

// Define your schema types
interface UserProfile {
  id: number;
  clerk_user_id: string;
  // Add other fields as needed
}

interface Booking {
  id: number;
  stylist: {
    id: number;
    name: string;
    location_city?: string;
    cover_image?: string;
  };
  appointment_date: string;
  appointment_time: string;
  end_time?: string;
  services: Array<{
    id: string;
    name: string;
    price: number;
    duration: number;
    description?: string;
  }>;
  total_amount: number;
  discount_amount?: number;
  promo_code?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'pending_payment';
  notes?: string;
  payment_method?: string;
  payment_status?: 'pending' | 'paid' | 'refunded' | 'failed';
  payment_intent_id?: string;
  created_at: string;
  updated_at: string;
  google_calendar_event_id?: string;
  calendar_integration_status?: 'pending' | 'created' | 'failed';
  cancellation_reason?: string;
  client_name?: string;
  service_name?: string;
  booking_date?: string;
  booking_time?: string;
  service_duration?: number;
  duration?: number;
  service_price?: number;
  price?: number;
}

// Create a type for your Directus schema
type MyCollections = {
  user_profiles: UserProfile[];
  bookings: Booking[];
};

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || '';

// Initialize the Directus client with proper typing
const directus = createDirectus<MyCollections>(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

/**
 * Create a booking in Directus
 */
export async function createBookingDirectus(
  bookingData: CreateBookingData,
  clerkUserId: string
): Promise<any> {
  try {
    logger.debug('Creating booking in Directus:', { bookingData, clerkUserId });

    // First, get the user profile to ensure it exists
    const userProfile = await directus.request(
      readItems('user_profiles', {
        filter: { clerk_user_id: { _eq: clerkUserId } },
        limit: 1,
        fields: ['id', 'clerk_user_id']
      })
    ) as UserProfile[];

    if (!userProfile || userProfile.length === 0) {
      throw new Error(`User profile not found for Clerk user ID: ${clerkUserId}`);
    }

    // Calculate end time based on service duration
    const totalDuration = bookingData.services.reduce((sum, service) => sum + service.duration, 0);
    const appointmentDateTime = new Date(`${bookingData.appointmentDate}T${bookingData.appointmentTime}`);
    const endDateTime = addMinutes(appointmentDateTime, totalDuration);
    const endTime = format(endDateTime, 'HH:mm');

    // Prepare booking data for Directus
    const directusBookingData: any = {
      stylist_id: bookingData.stylistId,
      user_id: clerkUserId, // Store the Clerk user ID as a string
      appointment_date: bookingData.appointmentDate,
      appointment_time: bookingData.appointmentTime,
      end_time: endTime,
      services: bookingData.services, // Store as JSON
      total_amount: bookingData.totalAmount,
      discount_amount: bookingData.discountAmount || null,
      promo_code: bookingData.promoCode || null,
      notes: bookingData.notes || null,
      status: 'pending_payment',
      payment_status: 'pending',
      payment_method: bookingData.paymentMethod || 'card',
    };

    // Create the booking using the Directus SDK
    const booking = await directus.request(
      createItem('bookings', directusBookingData)
    ) as Booking;
    
    logger.debug('✅ Booking created successfully:', booking);

    // Transform to match the Booking interface
    const result: Booking = {
      id: booking.id,
      stylist: {
        id: bookingData.stylistId,
        name: '' // Will be populated by the parent component
      },
      appointment_date: booking.appointment_date || bookingData.appointmentDate,
      appointment_time: booking.appointment_time || bookingData.appointmentTime,
      end_time: booking.end_time || endTime,
      services: Array.isArray(booking.services) 
        ? booking.services 
        : typeof booking.services === 'string' 
          ? JSON.parse(booking.services)
          : bookingData.services.map(s => ({
              id: s.id,
              name: s.name,
              price: s.price,
              duration: s.duration,
              description: s.description
            })),
      total_amount: booking.total_amount || bookingData.totalAmount,
      discount_amount: booking.discount_amount || bookingData.discountAmount,
      promo_code: booking.promo_code || bookingData.promoCode,
      status: (booking.status as 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'pending_payment') || 'pending_payment',
      payment_status: (booking.payment_status as 'pending' | 'paid' | 'refunded' | 'failed') || 'pending',
      payment_method: booking.payment_method || bookingData.paymentMethod || 'card',
      notes: booking.notes || bookingData.notes,
      // Directus returns date_created and date_updated fields
      created_at: booking.date_created || booking.date_updated || new Date().toISOString(),
      updated_at: booking.date_updated || booking.date_created || new Date().toISOString(),
      payment_intent_id: booking.payment_intent_id,
      google_calendar_event_id: booking.google_calendar_event_id,
      calendar_integration_status: booking.calendar_integration_status as 'pending' | 'created' | 'failed' | undefined,
      cancellation_reason: booking.cancellation_reason
    };

    return result;
  } catch (error) {
    logger.error('Error creating booking in Directus:', error);
    throw error;
  }
}


