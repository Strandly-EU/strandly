/**
 * Booking API utilities
 * Handles booking creation using Directus SDK
 */

import { createDirectus, rest, staticToken, readItems, createItem } from '@directus/sdk';
import { logger } from '@/utils/logger';
import { addMinutes, format } from 'date-fns';
import { getDirectusApiBaseUrl } from '@/lib/api-config';
import type { CreateBookingData } from '@/hooks/useBookings';

// Define your schema types
interface UserProfile {
  id: number;
  clerk_user_id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  status?: string;
  user_type?: string;
  phone_number?: string;
  avatar?: string | null;
  bio?: string;
}

// DirectusBooking represents the booking data as it comes from Directus
interface DirectusBooking {
  id: number;
  client: number | string;
  stylist_id: number;
  appointment_date: string;
  appointment_time: string;
  end_time?: string;
  services: string | any;
  total_amount: number;
  discount_amount?: number;
  promo_code?: string;
  status: string;
  notes?: string;
  payment_method?: string;
  payment_status?: string;
  payment_intent_id?: string;
  date_created?: string;
  date_updated?: string;
  google_calendar_event_id?: string;
  calendar_integration_status?: string;
  cancellation_reason?: string;
}

// Booking represents the booking data in our application
export interface Booking {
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
  status: string;
  notes?: string;
  payment_method?: string;
  payment_status?: string;
  payment_intent_id?: string;
  created_at: string;
  updated_at: string;
  google_calendar_event_id?: string;
  calendar_integration_status?: string;
  cancellation_reason?: string;
  client_name?: string;
  service_name?: string;
  booking_date?: string;
  booking_time?: string;
  service_duration?: number;
  duration?: number;
  service_price?: number;
  price?: number;
  receipt_url?: string;
  stylist_email?: string;
}

// Use environment-aware URL configuration
const DIRECTUS_URL = getDirectusApiBaseUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || '';

// Initialize the Directus client with any to bypass strict schema checks during transition
const directus = createDirectus<any>(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

/**
 * Create a booking in Directus
 */
export async function createBookingDirectus(
  bookingData: CreateBookingData,
  clerkUserId: string,
  clerkUser?: any
): Promise<any> {
  try {
    logger.debug('Creating booking in Directus:', { bookingData, clerkUserId });

    // First, get the user profile to ensure it exists
    let userProfile: UserProfile[] = [];
    
    try {
      userProfile = await directus.request(
        readItems('user_profiles', {
          filter: { clerk_user_id: { _eq: clerkUserId } },
          limit: 1,
          fields: ['id', 'clerk_user_id', 'email', 'first_name', 'last_name']
        })
      ) as UserProfile[];
    } catch (readErr) {
      logger.warn('Failed to read user profile, will attempt to create if needed:', readErr);
    }

    // If profile doesn't exist, attempt to create it
    if (!userProfile || userProfile.length === 0) {
      logger.info(`User profile not found for ${clerkUserId}, creating one...`);
      
      const email = clerkUser?.emailAddresses?.find(
        (e: any) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress || clerkUser?.emailAddresses?.[0]?.emailAddress || '';
      
      try {
        const newProfile = await directus.request(
          createItem('user_profiles', {
            clerk_user_id: clerkUserId,
            email: email,
            first_name: clerkUser?.firstName || '',
            last_name: clerkUser?.lastName || '',
            status: 'published',
            user_type: clerkUser?.publicMetadata?.userType || 'client'
          })
        ) as UserProfile;
        
        userProfile = [newProfile];
        logger.info(`Successfully created user profile for ${clerkUserId}`);
      } catch (createErr: any) {
        // If creation fails because it already exists (race condition or search failed), try to fetch it again
        if (createErr.errors?.[0]?.extensions?.code === 'RECORD_NOT_UNIQUE' || 
            createErr.message?.includes('RECORD_NOT_UNIQUE') ||
            createErr.message?.includes('already exists')) {
          logger.info('Profile created by another process or exists, fetching again...');
          userProfile = await directus.request(
            readItems('user_profiles', {
              filter: { clerk_user_id: { _eq: clerkUserId } },
              limit: 1,
              fields: ['id', 'clerk_user_id', 'email', 'first_name', 'last_name']
            })
          ) as UserProfile[];
        } else {
          throw createErr;
        }
      }
    }

    if (!userProfile || userProfile.length === 0) {
      throw new Error(`Failed to find or create user profile for ${clerkUserId}`);
    }

    // Calculate end time based on service duration
    const totalDuration = bookingData.services.reduce((sum, service) => sum + service.duration, 0);
    const appointmentDateTime = new Date(`${bookingData.appointmentDate}T${bookingData.appointmentTime}`);
    const endDateTime = addMinutes(appointmentDateTime, totalDuration);
    const endTime = format(endDateTime, 'HH:mm');

    // PRE-BOOKING COLLISION CHECK
    // Ensure the slot wasn't snatched by another user in the time they took to click confirm.
    try {
      const existingBookingsResponse = await directus.request(
        readItems('bookings', {
          filter: {
            stylist_id: { _eq: bookingData.stylistId },
            appointment_date: { _eq: bookingData.appointmentDate },
            status: { _nin: ['cancelled', 'completed'] }
          },
          fields: ['appointment_time', 'end_time', 'status', 'date_created']
        })
      );
      
      const existingBookings = (existingBookingsResponse || []) as Array<{appointment_time: string, end_time?: string, status?: string, date_created?: string}>;
      
      const hasOverlap = existingBookings.some(b => {
        // Ignore expired pending_payment holds (>15 mins)
        if (b.status === 'pending_payment' && b.date_created) {
          const minutesSinceCreation = (new Date().getTime() - new Date(b.date_created).getTime()) / (1000 * 60);
          if (minutesSinceCreation > 15) return false;
        }

        const bStart = new Date(`${bookingData.appointmentDate}T${b.appointment_time}`);
        const bEnd = b.end_time 
          ? new Date(`${bookingData.appointmentDate}T${b.end_time}`)
          : addMinutes(bStart, 60); // fallback duration

        return appointmentDateTime < bEnd && endDateTime > bStart;
      });

      if (hasOverlap) {
        throw new Error('This time slot is no longer available. Please select another time.');
      }
    } catch (checkErr: any) {
      if (checkErr.message === 'This time slot is no longer available. Please select another time.') {
        throw checkErr;
      }
      logger.warn('Failed to verify slot availability prior to booking, proceeding anyway:', checkErr);
    }

    // Prepare booking data for Directus
    const directusBookingData: any = {
      stylist_id: bookingData.stylistId,
      client: userProfile[0].id, // Link to the user profile ID (M2O relation field)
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
    const booking = (await directus.request(
      createItem('bookings', directusBookingData)
    )) as unknown as DirectusBooking;
    
    logger.debug('✅ Booking created successfully:', booking);

    // Send email notifications (Placeholder)
    // In a real app, this would trigger a backend function or Directus Flow
    sendBookingEmails(booking, userProfile[0]).catch((err: Error) => logger.error('Failed to send emails:', err));

    // Parse services if it's a string
    const services = typeof booking.services === 'string' 
      ? JSON.parse(booking.services) 
      : Array.isArray(booking.services)
        ? booking.services
        : bookingData.services;

    // Transform to match the Booking interface
    const result: Booking = {
      id: booking.id,
      stylist: {
        id: booking.stylist_id || bookingData.stylistId,
        name: '' // Will be populated by the parent component
      },
      appointment_date: booking.appointment_date || bookingData.appointmentDate,
      appointment_time: booking.appointment_time || bookingData.appointmentTime,
      end_time: booking.end_time || endTime,
      services: services.map((s: any) => ({
        id: s.id,
        name: s.name,
        price: s.price,
        duration: s.duration,
        description: s.description
      })),
      total_amount: booking.total_amount || bookingData.totalAmount,
      discount_amount: booking.discount_amount || bookingData.discountAmount,
      promo_code: booking.promo_code || bookingData.promoCode,
      status: booking.status || 'pending_payment',
      payment_status: booking.payment_status || 'pending',
      payment_method: booking.payment_method || bookingData.paymentMethod || 'card',
      notes: booking.notes || bookingData.notes,
      // Map Directus date fields to our interface
      created_at: booking.date_created || new Date().toISOString(),
      updated_at: booking.date_updated || new Date().toISOString(),
      payment_intent_id: booking.payment_intent_id,
      google_calendar_event_id: booking.google_calendar_event_id,
      calendar_integration_status: booking.calendar_integration_status,
      cancellation_reason: booking.cancellation_reason
    };

    return result;
  } catch (error) {
    logger.error('Error creating booking in Directus:', error);
    throw error;
  }
}

/**
 * Fetch bookings from Directus with role-based filtering
 * @deprecated Use useBookings hook which uses the Authenticated Server API instead.
 * This function uses a static token which may have insufficient permissions.
 */
export async function fetchBookingsDirectus(
  clerkUserId: string,
  role: 'client' | 'stylist' = 'client',
  status?: string,
  limit: number = 50,
  offset: number = 0
): Promise<{ bookings: Booking[], total: number }> {
  try {
    logger.warn('⚠️ fetchBookingsDirectus is deprecated. Please use useBookings hook.');
    logger.debug(`Fetching bookings for ${role} (User: ${clerkUserId})`);

    const filter: any = {};

    if (role === 'client') {
      // Filter by user_id (clerk_user_id)
      filter.client = { _eq: clerkUserId };
    } else {
      // Filter by stylist_id
      // First, we need to find the stylist profile for this user
      const stylistProfiles = await directus.request(
        readItems('stylist_profiles', {
          filter: { clerk_user_id: { _eq: clerkUserId } },
          fields: ['id'],
          limit: 1
        })
      );

      if (!stylistProfiles || stylistProfiles.length === 0) {
        logger.warn(`No stylist profile found for user ${clerkUserId}`);
        return { bookings: [], total: 0 };
      }

      const stylistId = stylistProfiles[0].id;
      filter.stylist_id = { _eq: stylistId };
    }

    if (status) {
      filter.status = { _eq: status };
    }

    // Fetch bookings
    const result = await directus.request(
      readItems('bookings', {
        filter,
        limit,
        offset,
        sort: ['-appointment_date', '-appointment_time'],
        fields: ['*', 'stylist_id' as any, 'user_id' as any] // Fetch basic details, expand later if needed
      })
    );
    
    // Map to Booking interface
    const bookings = result.map((b: any) => {
      // Parse services if string
      const services = typeof b.services === 'string' 
        ? JSON.parse(b.services) 
        : Array.isArray(b.services)
          ? b.services
          : [];

      return {
        id: b.id,
        stylist: {
          id: b.stylist_id?.id || b.stylist_id,
          name: b.stylist_id?.business_name || b.stylist_id?.stylist_name || 'Stylist',
          location_city: b.stylist_id?.location_city,
          cover_image: b.stylist_id?.cover_image?.filename_disk || b.stylist_id?.cover_image?.id
        },
        appointment_date: b.appointment_date,
        appointment_time: b.appointment_time,
        end_time: b.end_time,
        services: services.map((s: any) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          duration: s.duration,
          description: s.description
        })),
        total_amount: b.total_amount,
        discount_amount: b.discount_amount,
        promo_code: b.promo_code,
        status: b.status,
        payment_status: b.payment_status,
        payment_method: b.payment_method,
        notes: b.notes,
        created_at: b.date_created,
        updated_at: b.date_updated,
        payment_intent_id: b.payment_intent_id,
        google_calendar_event_id: b.google_calendar_event_id,
        calendar_integration_status: b.calendar_integration_status,
        cancellation_reason: b.cancellation_reason,
        // Additional fields for UI
        client_name: 'Client', // We might need to fetch client name if role is stylist
        service_name: services[0]?.name,
        booking_date: b.appointment_date,
        booking_time: b.appointment_time,
        service_duration: services.reduce((acc: number, s: any) => acc + (s.duration || 0), 0),
        duration: services.reduce((acc: number, s: any) => acc + (s.duration || 0), 0),
        service_price: b.total_amount,
        price: b.total_amount
      } as Booking;
    });

    // If role is stylist, we should try to get client names
    if (role === 'stylist') {
       // We need to fetch user profiles for these bookings
       const clientIds = [...new Set(result.map((b: any) => b.client as string))];
       if (clientIds.length > 0) {
         const userProfiles = await directus.request(
           readItems('user_profiles', {
             filter: { id: { _in: clientIds } },
             fields: ['id', 'first_name', 'last_name']
           })
         ) as UserProfile[];

         const userMap = new Map(userProfiles.map((u: any) => [u.id, u]));
         
         bookings.forEach(b => {
            const originalBooking = result.find((rb: any) => rb.id === b.id);
            if (originalBooking && userMap.has(originalBooking.client)) {
              const u = userMap.get(originalBooking.client);
              b.client_name = `${u.first_name || ''} ${u.last_name || ''}`.trim() || 'Client';
            }
         });
       }
    }

    // If role is client, we should try to get stylist names/details if they weren't expanded
    if (role === 'client') {
      const missingStylistIds = [...new Set(
        bookings
          .filter(b => b.stylist.name === 'Stylist' || b.stylist.name === 'Unknown Stylist')
          .map(b => b.stylist.id)
      )];

      if (missingStylistIds.length > 0) {
        try {
          // Define StylistProfile type for this request
          interface StylistProfile {
            id: number;
            business_name: string;
            stylist_name: string;
            location_city?: string;
            cover_image?: { id: string; filename_disk: string } | string;
          }

          const stylistProfiles = await directus.request(
             readItems('stylist_profiles', {
               filter: { id: { _in: missingStylistIds } },
               fields: ['id', 'business_name', 'stylist_name', 'location_city', 'cover_image']
             })
          ) as unknown as StylistProfile[];

          const stylistMap = new Map(stylistProfiles.map((s) => [s.id, s]));

          bookings.forEach(b => {
             // TS Guard: id matches key of map which is number
             const sId = Number(b.stylist.id); 
             if (stylistMap.has(sId)) {
               const s = stylistMap.get(sId)!;
               
               // Safely handle cover_image which could be object or string or undefined
               let coverImageId: string | undefined;
               if (typeof s.cover_image === 'object' && s.cover_image !== null) {
                   coverImageId = s.cover_image.filename_disk || s.cover_image.id;
               } else if (typeof s.cover_image === 'string') {
                   coverImageId = s.cover_image;
               }

               b.stylist = {
                 ...b.stylist,
                 name: s.business_name || s.stylist_name || 'Stylist',
                 location_city: s.location_city,
                 cover_image: coverImageId
               };
             }
          });
        } catch (err) {
           logger.error('Failed to fetch missing stylist profiles:', err);
           // Continue with existing data if this fails
        }
      }
    }

    return { bookings, total: bookings.length };
  } catch (error) {
    logger.error('Error fetching bookings from Directus:', error);
    throw error;
  }
}

/**
 * Send booking emails (Handled by backend payment service)
 */
async function sendBookingEmails(booking: DirectusBooking, _user: UserProfile) {
  // Emails are now automatically sent by the stripe-server's directus-payment-service.ts
  // when the payment_intent.succeeded webhook is received.
  logger.info(`📧 [PARITY] Emails for booking #${booking.id} are handled server-side.`);
  
  // TODO: Implement Client Push Notification
  // TODO: Implement Stylist Push Notification
}


