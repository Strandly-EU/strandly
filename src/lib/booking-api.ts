/**
 * Booking API utilities
 * Handles booking creation using Directus SDK
 */

import { createDirectus, rest, createItem, staticToken } from '@directus/sdk';
import { logger } from '@/utils/logger';
import { addMinutes, format } from 'date-fns';
import type { CreateBookingData } from '@/hooks/useBookings';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || '';

const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

/**
 * Create a booking in Directus
 */
export async function createBookingDirectus(
  bookingData: CreateBookingData,
  userId: string
): Promise<any> {
  try {
    logger.debug('Creating booking in Directus:', bookingData);

    // Calculate end time based on service duration
    const totalDuration = bookingData.services.reduce((sum, service) => sum + service.duration, 0);
    const appointmentDateTime = new Date(`${bookingData.appointmentDate}T${bookingData.appointmentTime}`);
    const endDateTime = addMinutes(appointmentDateTime, totalDuration);
    const endTime = format(endDateTime, 'HH:mm');

    // Prepare booking data for Directus
    const directusBookingData: any = {
      stylist_id: bookingData.stylistId,
      user_id: userId, // Explicitly set the user_id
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

    const booking = await directus.request(
      createItem('bookings', directusBookingData)
    );
    logger.debug('✅ Booking created successfully:', booking);

    // Transform to match Booking interface
    return {
      id: booking.id,
      stylist: {
        id: booking.stylist_id || bookingData.stylistId,
        name: '', // Will be populated by fetch
      },
      appointment_date: booking.appointment_date || bookingData.appointmentDate,
      appointment_time: booking.appointment_time || bookingData.appointmentTime,
      end_time: booking.end_time || endTime,
      services: Array.isArray(booking.services) 
        ? booking.services 
        : typeof booking.services === 'string' 
          ? JSON.parse(booking.services) 
          : bookingData.services,
      total_amount: booking.total_amount || bookingData.totalAmount,
      discount_amount: booking.discount_amount || bookingData.discountAmount,
      promo_code: booking.promo_code || bookingData.promoCode,
      status: booking.status || 'pending_payment',
      payment_status: booking.payment_status || 'pending',
      payment_method: booking.payment_method || bookingData.paymentMethod,
      notes: booking.notes || bookingData.notes,
      created_at: booking.date_created || booking.created_at || new Date().toISOString(),
      updated_at: booking.date_updated || booking.updated_at || new Date().toISOString(),
    };
  } catch (error) {
    logger.error('Error creating booking in Directus:', error);
    throw error;
  }
}


