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
  user_id: string;
  // Add other fields as needed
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

    // Transform to match the expected Booking interface
    const result: Booking = {
      id: booking.id,
      user_id: clerkUserId,
      stylist_id: bookingData.stylistId,
      appointment_date: booking.appointment_date || bookingData.appointmentDate,
      appointment_time: booking.appointment_time || bookingData.appointmentTime,
      end_time: booking.end_time || endTime,
      services: Array.isArray(booking.services) 
        ? booking.services 
        : typeof booking.services === 'string' 
          ? JSON.parse(booking.services) 
          : bookingData.services,
      total_amount: booking.total_amount || bookingData.totalAmount,
      discount_amount: booking.discount_amount || bookingData.discountAmount || null,
      promo_code: booking.promo_code || bookingData.promoCode || null,
      status: (booking.status as 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'pending_payment') || 'pending_payment',
      payment_status: (booking.payment_status as 'pending' | 'paid' | 'refunded' | 'failed') || 'pending',
      payment_method: booking.payment_method || bookingData.paymentMethod || 'card',
      notes: booking.notes || bookingData.notes || null,
      created_at: booking.date_created || booking.created_at || new Date().toISOString(),
      updated_at: booking.date_updated || booking.updated_at || new Date().toISOString(),
    };

    return result;
  } catch (error) {
    logger.error('Error creating booking in Directus:', error);
    throw error;
  }
}


