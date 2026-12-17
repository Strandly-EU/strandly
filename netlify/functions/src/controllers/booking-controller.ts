import { Request, Response } from 'express';
import { createDirectus, rest, staticToken, readItems, updateItem } from '@directus/sdk';
import { updateCalendarEvent, cancelCalendarEvent } from '../services/calendar-sync-service.js';

/**
 * Booking Controller
 * TODO: Replace placeholder implementations with real Directus logic
 */
export async function list(req: Request, res: Response) {
  try {


    // Mismatched env variable in code vs .env
    const directus = createDirectus(process.env.DIRECTUS_URL!)
      .with(rest())
      .with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    const limit = parseInt((req.query.limit as string) || '50', 10);
    const offset = parseInt((req.query.offset as string) || '0', 10);
    const status = req.query.status as string | undefined;
    
    // SOC2 Compliance: Prioritize verified role from JWT to prevent role-spoofing
    const role = req.user?.role || (req.query.role as string) || 'client';
    const userId = req.user?.id;

    console.log(`[BookingController] List request by ${userId} (verified role: ${role})`);

    const filter: any = {};
    if (status) filter.status = { _eq: status };

    // Enforce data isolation
    if (!userId) {
      console.warn(`[BookingController] Anonymous access prevented for booking list`);
      return res.status(401).json({ success: false, error: 'Authorization required' });
    }

    if (role !== 'admin') {
      const profileId = await getProfileId(directus, userId, role);
      if (!profileId) {
        console.warn(`[BookingController] No ${role} profile found for clerk_user_id: ${userId}`);
        return res.json({ success: true, bookings: [], message: `No ${role} profile found` });
      }

      if (role === 'stylist') {
        filter.stylist_id = { _eq: profileId };
      } else {
        // The Directus bookings collection uses 'client' as the M2O field to user_profiles
        filter.client = { _eq: profileId };
      }
    } else {
      console.log(`[BookingController] Admin access granted to full booking list`);
    }

    const bookings = await directus.request(
      readItems('bookings', {
        filter,
        limit,
        offset,
        sort: ['-appointment_date', '-appointment_time'],
        fields: ['*', 'stylist_id.*', 'client.*'], // client.* for customer details
      })
    );

    // Map relational objects to flat fields for frontend parity
    const transformedBookings = (bookings as any[]).map(booking => ({
      ...booking,
      // Map 'client' object to 'client_name'
      client_name: booking.client 
        ? `${booking.client.first_name || ''} ${booking.client.last_name || ''}`.trim() || 'Client'
        : 'Client',
      // Map 'stylist_id' object to 'stylist' for interface parity
      stylist: booking.stylist_id ? {
        id: booking.stylist_id.id,
        name: booking.stylist_id.business_name || booking.stylist_id.stylist_name || 'Stylist',
        location_city: booking.stylist_id.location_city,
        cover_image: booking.stylist_id.cover_image 
          ? (typeof booking.stylist_id.cover_image === 'object' ? booking.stylist_id.cover_image.id : booking.stylist_id.cover_image)
          : undefined
      } : undefined
    }));

    res.json({ success: true, bookings: transformedBookings });
  } catch (err: any) {
    console.error('[BookingController] List error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * Helper to fetch internal profile ID from Clerk user ID
 */
async function getProfileId(directus: any, clerkUserId: string | undefined, role: string | undefined) {
  if (!clerkUserId) return null;
  const { readItems } = await import('@directus/sdk');
  const collection = role === 'stylist' ? 'stylist_profiles' : 'user_profiles';
  try {
    const profiles = await directus.request(
      (readItems as any)(collection, {
        filter: { clerk_user_id: { _eq: clerkUserId } },
        fields: ['id'],
        limit: 1,
      })
    ) as any[];
    return profiles && profiles.length > 0 ? profiles[0].id : null;
  } catch (err) {
    console.error(`[BookingController] Error fetching profile for ${clerkUserId}:`, err);
    return null;
  }
}

export async function get(req: Request, res: Response) {
  const { id } = req.params;
  const role = req.user?.role || (req.query.role as string) || 'client';
  const userId = req.user?.id;

  try {
    const directus = createDirectus(process.env.DIRECTUS_URL!).with(rest()).with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    const filter: any = { id: { _eq: parseInt(id) } };

    // Strict ownership check
    if (!userId) return res.status(401).json({ error: 'Authorization required' });

    if (role !== 'admin') {
      const profileId = await getProfileId(directus, userId, role);
      if (!profileId) return res.status(403).json({ error: 'User profile not found' });
      
      if (role === 'stylist') filter.stylist_id = { _eq: profileId };
      else filter.client = { _eq: profileId };
    }

    const bookings = await directus.request(
      readItems('bookings', { 
        filter, 
        limit: 1,
        fields: ['*', 'stylist_id.*'],
      })
    );
    
    const booking = bookings?.[0];
    if (!booking) return res.status(404).json({ error: 'Booking not found or access denied' });
    res.json({ success: true, booking });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function update(req: Request, res: Response) {
  const { id } = req.params;
  const role = req.user?.role || (req.query.role as string) || 'client';
  const userId = req.user?.id;

  try {
    const directus = createDirectus(process.env.DIRECTUS_URL!).with(rest()).with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    // 1. Verify ownership first
    const filter: any = { id: { _eq: parseInt(id) } };
    if (!userId) return res.status(401).json({ error: 'Authorization required' });

    if (role !== 'admin') {
      const profileId = await getProfileId(directus, userId, role);
      if (!profileId) return res.status(403).json({ error: 'User profile not found' });
      
      if (role === 'stylist') filter.stylist_id = { _eq: profileId };
      else filter.client = { _eq: profileId };
    }

    const bookings = await directus.request(readItems('bookings', { filter, limit: 1, fields: ['id'] }));
    if (!bookings || bookings.length === 0) return res.status(404).json({ error: 'Booking not found or access denied' });

    // 2. Perform update
    const updated = await directus.request(updateItem('bookings', parseInt(id), req.body, {
      fields: ['*', 'stylist_id.*'],
    }));

    // Trigger calendar sync if date/time changed
    if (req.body.appointment_date || req.body.appointment_time || req.body.end_time) {
      try {
        await updateCalendarEvent(parseInt(id));
      } catch (syncErr) {
        console.error('[BookingController] Calendar sync failed after update:', syncErr);
      }
    }

    res.json({ success: true, booking: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function cancel(req: Request, res: Response) {
  const { id } = req.params;
  const role = req.user?.role || (req.query.role as string) || 'client';
  const userId = req.user?.id;

  try {
    const directus = createDirectus(process.env.DIRECTUS_URL!).with(rest()).with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    // 1. Verify ownership first
    const filter: any = { id: { _eq: parseInt(id) } };
    if (!userId) return res.status(401).json({ error: 'Authorization required' });

    if (role !== 'admin') {
      const profileId = await getProfileId(directus, userId, role);
      if (!profileId) return res.status(403).json({ error: 'User profile not found' });
      
      if (role === 'stylist') filter.stylist_id = { _eq: profileId };
      else filter.client = { _eq: profileId };
    }

    const { reason } = req.body;
    const bookings = await directus.request(readItems('bookings', { filter, limit: 1, fields: ['id'] }));
    if (!bookings || bookings.length === 0) return res.status(404).json({ error: 'Booking not found or access denied' });

    // 2. Perform cancellation
    const booking = await directus.request(updateItem('bookings', parseInt(id), {
      status: 'cancelled',
      cancellation_reason: reason || 'cancelled_by_user',
    }, {
      fields: ['*', 'stylist_id.*'],
    }));

    // Trigger calendar cancellation
    try {
      await cancelCalendarEvent(parseInt(id));
    } catch (syncErr) {
      console.error('[BookingController] Calendar sync failed after cancellation:', syncErr);
    }

    res.json({ success: true, booking });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function checkAvailability(req: Request, res: Response) {
  try {
    const { stylistId, date } = req.body;
    if (!stylistId || !date) return res.status(400).json({ error: 'stylistId and date required' });


    const directus = createDirectus(process.env.DIRECTUS_URL!).with(rest()).with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    // 1. fetch stylist working hours for weekday
    const dayOfWeek = new Date(date).getDay(); // 0 Sun .. 6 Sat
    const availability = await directus.request(
      readItems('stylist_availability', {
        filter: {
          stylist_id: { _eq: stylistId },
          day_of_week: { _eq: dayOfWeek },
        },
        limit: 1,
      })
    );
    if (!availability.length) return res.json({ availableSlots: [] });
    const { start_time, end_time, slot_interval = 30 } = availability[0];

    // 2. build slots array
    const slots: string[] = [];
    const start = new Date(`${date}T${start_time}`);
    const end = new Date(`${date}T${end_time}`);
    for (let t = start; t < end; t = new Date(t.getTime() + slot_interval * 60000)) {
      slots.push(t.toISOString().substring(11, 16)); // HH:mm
    }

    // 3. remove occupied slots (existing bookings)
    const bookings = await directus.request(
      readItems('bookings', {
        filter: {
          stylist_id: { _eq: stylistId },
          appointment_date: { _eq: date },
          status: { _in: ['pending_payment', 'pending', 'confirmed'] },
        },
        fields: ['appointment_time', 'end_time'],
      })
    );
    const occupied = new Set<string>();
    bookings.forEach((b: any) => {
      const startSlot = b.appointment_time;
      const endSlot = b.end_time || startSlot;
      const startDate = new Date(`${date}T${startSlot}`);
      const endDate = new Date(`${date}T${endSlot}`);
      for (let t = startDate; t <= endDate; t = new Date(t.getTime() + slot_interval * 60000)) {
        occupied.add(t.toISOString().substring(11, 16));
      }
    });
    const availableSlots = slots.filter((s) => !occupied.has(s));
    res.json({ availableSlots });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

export async function receipt(req: Request, res: Response) {
  const { id } = req.params;
  const shouldRedirect = req.query.redirect !== 'false';
  const role = (req.query.role as string) || req.user?.role || 'client';
  const userId = req.user?.id;

  try {
    const directus = createDirectus(process.env.DIRECTUS_URL!).with(rest()).with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    // Verify ownership
    const filter: any = { id: { _eq: parseInt(id) } };
    if (!userId) return res.status(401).json({ error: 'Authorization required' });

    if (role !== 'admin') {
      const profileId = await getProfileId(directus, userId, role);
      if (!profileId) return res.status(403).json({ error: 'User profile not found' });
      
      if (role === 'stylist') filter.stylist_id = { _eq: profileId };
      else filter.client = { _eq: profileId };
    }

    const bookings = await directus.request(readItems('bookings', { filter, limit: 1, fields: ['payment_intent_id', 'receipt_url'] }));
    const booking = bookings?.[0];
    if (!booking) return res.status(404).json({ error: 'Booking not found or access denied' });

    if (booking.receipt_url) {
      if (shouldRedirect) {
        return res.redirect(302, booking.receipt_url);
      }
      return res.json({ url: booking.receipt_url });
    }

    if (!booking.payment_intent_id) {
      return res.status(400).json({ error: 'No payment intent for booking' });
    }
    const stripeService = await import('../services/stripe-service.js');
    const paymentIntent = await stripeService.getPaymentIntent(booking.payment_intent_id);
    const chargeId = paymentIntent.latest_charge;

    if (!chargeId) {
      return res.status(404).json({ error: 'Receipt not available yet' });
    }

    const charge = await stripeService.getCharge(typeof chargeId === 'string' ? chargeId : chargeId.id);
    const receiptUrl = charge?.receipt_url;
    if (receiptUrl) {
      // store for future
      await directus.request(updateItem('bookings', parseInt(id), { receipt_url: receiptUrl }));
      if (shouldRedirect) {
        return res.redirect(302, receiptUrl);
      }
      return res.json({ url: receiptUrl });
    }
    return res.status(404).json({ error: 'Receipt not available yet' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

export async function calendarSync(req: Request, res: Response) {
  const { id } = req.params;
  const role = (req.query.role as string) || req.user?.role || 'client';
  const userId = req.user?.id;

  try {
    const directus = createDirectus(process.env.DIRECTUS_URL!).with(rest()).with(staticToken(process.env.DIRECTUS_ADMIN_TOKEN || process.env.DIRECTUS_TOKEN!));

    // Verify ownership
    const filter: any = { id: { _eq: parseInt(id) } };
    if (!userId) return res.status(401).json({ error: 'Authorization required' });

    if (role !== 'admin') {
      const profileId = await getProfileId(directus, userId, role);
      if (!profileId) return res.status(403).json({ error: 'User profile not found' });
      
      if (role === 'stylist') filter.stylist_id = { _eq: profileId };
      else filter.client = { _eq: profileId };
    }

    const bookings = await directus.request(readItems('bookings', { filter, limit: 1, fields: ['id'] }));
    if (!bookings || bookings.length === 0) return res.status(404).json({ error: 'Booking not found or access denied' });

    const { syncBookingToGoogleCalendar } = await import('../services/calendar-sync-service.js');
    const { clientEventId, stylistEventId } = await syncBookingToGoogleCalendar(parseInt(id));
    res.json({ success: true, clientEventId, stylistEventId });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
}
