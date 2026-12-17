import { google } from 'googleapis';
import { createDirectus, rest, staticToken, readItems, updateItem } from '@directus/sdk';
import logger from '../utils/logger.js';

/**
 * Calendar Sync Service
 * Handles inserting/updating events in Google Calendar for bookings.
 *
 * Environment variables required:
 *   GOOGLE_CLIENT_ID
 *   GOOGLE_CLIENT_SECRET
 *   GOOGLE_REDIRECT_URI (must match OAuth credentials)
 *   DIRECTUS_URL
 *   DIRECTUS_TOKEN (static admin token)
 */

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
  DIRECTUS_URL = 'https://api.strandlyeu.com',
  DIRECTUS_TOKEN = '',
} = process.env;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  logger.warn('Google OAuth credentials are not set – calendar sync will fail until configured.');
}

const directus = createDirectus(DIRECTUS_URL).with(rest()).with(staticToken(DIRECTUS_TOKEN || ''));

type Booking = {
  id: number;
  appointment_date: string;
  appointment_time: string;
  end_time?: string;
  services: any[];
  stylist_id: number;
  client_id?: number;
  stylist_calendar_event_id?: string;
  client_calendar_event_id?: string;
  calendar_integration_status?: string;
};

type UserProfile = {
  id?: number;
  first_name?: string;
  last_name?: string;
  email?: string;
  google_refresh_token?: string;
  google_email?: string;
  google_calendar_id?: string;
};

const SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

function getOAuth2Client(refreshToken: string) {
  const oauth2Client = new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return oauth2Client;
}

async function fetchBooking(bookingId: number): Promise<Booking> {
  const [booking] = await directus.request(
    readItems('bookings', {
      filter: { id: { _eq: bookingId } },
      limit: 1,
      fields: ['*']
    })
  );
  if (!booking) throw new Error(`Booking ${bookingId} not found`);
  return booking as unknown as Booking;
}

async function fetchUserProfile(profileId: number): Promise<UserProfile | null> {
  const [profile] = await directus.request(
    readItems('user_profiles', {
      filter: { id: { _eq: profileId } },
      limit: 1,
      fields: ['id', 'first_name', 'last_name', 'email', 'google_refresh_token', 'google_email', 'google_calendar_id']
    })
  );
  return profile || null;
}

async function insertEventWithRetry(params: {
  oauth2Client: any;
  calendarId?: string;
  summary: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
  attendeeEmail?: string;
}): Promise<string> {
  const calendar = google.calendar({ version: 'v3', auth: params.oauth2Client });
  const attempt = async () => {
    const { data } = await calendar.events.insert({
      calendarId: params.calendarId || 'primary',
      requestBody: {
        summary: params.summary,
        description: params.description,
        start: { dateTime: params.startDateTime },
        end: { dateTime: params.endDateTime },
        attendees: params.attendeeEmail ? [{ email: params.attendeeEmail }] : undefined,
      },
    });
    return data.id as string;
  };
  try {
    return await attempt();
  } catch (err: any) {
    if (err?.code === 401 || err?.errors?.[0]?.reason === 'authError') {
      // Attempt token refresh
      try {
        await params.oauth2Client.refreshAccessToken();
        return await attempt();
      } catch (refreshErr) {
        throw refreshErr;
      }
    }
    throw err;
  }
}

async function updateEventWithRetry(params: {
  oauth2Client: any;
  calendarId?: string;
  eventId: string;
  summary: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
}): Promise<void> {
  const calendar = google.calendar({ version: 'v3', auth: params.oauth2Client });
  const attempt = async () => {
    await calendar.events.patch({
      calendarId: params.calendarId || 'primary',
      eventId: params.eventId,
      requestBody: {
        summary: params.summary,
        description: params.description,
        start: { dateTime: params.startDateTime },
        end: { dateTime: params.endDateTime },
      },
    });
  };
  try {
    await attempt();
  } catch (err: any) {
    if (err?.code === 401 || err?.errors?.[0]?.reason === 'authError') {
      await params.oauth2Client.refreshAccessToken();
      await attempt();
    } else {
      throw err;
    }
  }
}

async function deleteEventWithRetry(params: {
  oauth2Client: any;
  calendarId?: string;
  eventId: string;
}): Promise<void> {
  const calendar = google.calendar({ version: 'v3', auth: params.oauth2Client });
  const attempt = async () => {
    await calendar.events.delete({
      calendarId: params.calendarId || 'primary',
      eventId: params.eventId,
    });
  };
  try {
    await attempt();
  } catch (err: any) {
    if (err?.code === 404) return; // Already deleted
    if (err?.code === 401 || err?.errors?.[0]?.reason === 'authError') {
      await params.oauth2Client.refreshAccessToken();
      await attempt();
    } else {
      throw err;
    }
  }
}

export async function syncBookingToGoogleCalendar(bookingId: number) {
  const booking = await fetchBooking(bookingId);

  // Parse times – expect stored in HH:mm
  const startDateTime = new Date(`${booking.appointment_date}T${booking.appointment_time}`);
  const endDateTime = booking.end_time
    ? new Date(`${booking.appointment_date}T${booking.end_time}`)
    : new Date(startDateTime.getTime() + 60 * 60 * 1000); // fallback 1h

  // Get client & stylist profiles
  const clientProfile = booking.client_id ? (await fetchUserProfile(booking.client_id) as UserProfile) : null;
  const stylistProfile = booking.stylist_id ? (await fetchUserProfile(booking.stylist_id) as UserProfile) : null;

  const eventSummary = booking.services?.map((s: any) => s.name).join(', ') || 'Hair appointment';
  const eventDescription = `Booking #${booking.id} via Strandly`;

  let clientEventId: string | undefined;
  let stylistEventId: string | undefined;

  // Insert for client
  if (clientProfile?.google_refresh_token) {
    try {
      const oauth = getOAuth2Client(clientProfile.google_refresh_token);
      clientEventId = await insertEventWithRetry({
        oauth2Client: oauth,
        calendarId: clientProfile.google_calendar_id || undefined,
        summary: eventSummary,
        description: eventDescription,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        attendeeEmail: stylistProfile?.email,
      });
    } catch (err) {
      logger.error('Failed to insert client calendar event', { bookingId, error: err });
    }
  }

  // Insert for stylist
  if (stylistProfile?.google_refresh_token) {
    try {
      const oauth = getOAuth2Client(stylistProfile.google_refresh_token);
      stylistEventId = await insertEventWithRetry({
        oauth2Client: oauth,
        calendarId: stylistProfile.google_calendar_id || undefined,
        summary: eventSummary,
        description: eventDescription,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        attendeeEmail: clientProfile?.email,
      });
    } catch (err) {
      logger.error('Failed to insert stylist calendar event', { bookingId, error: err });
    }
  }

  const update: any = {
    calendar_integration_status: clientEventId || stylistEventId ? 'synced' : 'failed',
    calendar_integration_error: clientEventId || stylistEventId ? null : 'No Google tokens',
  };
  if (clientEventId) update.client_calendar_event_id = clientEventId;
  if (stylistEventId) update.stylist_calendar_event_id = stylistEventId;

  await directus.request(updateItem('bookings', bookingId, update));

  return { clientEventId, stylistEventId };
}

export async function updateCalendarEvent(bookingId: number) {
  const booking = await fetchBooking(bookingId);
  if (!booking.client_calendar_event_id && !booking.stylist_calendar_event_id) {
    return syncBookingToGoogleCalendar(bookingId); // Fallback to insert if not synced yet
  }

  const startDateTime = new Date(`${booking.appointment_date}T${booking.appointment_time}`);
  const endDateTime = booking.end_time
    ? new Date(`${booking.appointment_date}T${booking.end_time}`)
    : new Date(startDateTime.getTime() + 60 * 60 * 1000);

  const clientProfile = booking.client_id ? (await fetchUserProfile(booking.client_id)) : null;
  const stylistProfile = booking.stylist_id ? (await fetchUserProfile(booking.stylist_id)) : null;

  const eventSummary = booking.services?.map((s: any) => s.name).join(', ') || 'Hair appointment';
  const eventDescription = `Booking #${booking.id} via Strandly`;

  if (booking.client_calendar_event_id && clientProfile?.google_refresh_token) {
    try {
      const oauth = getOAuth2Client(clientProfile.google_refresh_token);
      await updateEventWithRetry({
        oauth2Client: oauth,
        calendarId: clientProfile.google_calendar_id || undefined,
        eventId: booking.client_calendar_event_id,
        summary: eventSummary,
        description: eventDescription,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
      });
    } catch (err) {
      logger.error('Failed to update client calendar event', { bookingId, error: err });
    }
  }

  if (booking.stylist_calendar_event_id && stylistProfile?.google_refresh_token) {
    try {
      const oauth = getOAuth2Client(stylistProfile.google_refresh_token);
      await updateEventWithRetry({
        oauth2Client: oauth,
        calendarId: stylistProfile.google_calendar_id || undefined,
        eventId: booking.stylist_calendar_event_id,
        summary: eventSummary,
        description: eventDescription,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
      });
    } catch (err) {
      logger.error('Failed to update stylist calendar event', { bookingId, error: err });
    }
  }
}

export async function cancelCalendarEvent(bookingId: number) {
  const booking = await fetchBooking(bookingId);
  const clientProfile = booking.client_id ? (await fetchUserProfile(booking.client_id)) : null;
  const stylistProfile = booking.stylist_id ? (await fetchUserProfile(booking.stylist_id)) : null;

  if (booking.client_calendar_event_id && clientProfile?.google_refresh_token) {
    try {
      const oauth = getOAuth2Client(clientProfile.google_refresh_token);
      await deleteEventWithRetry({
        oauth2Client: oauth,
        calendarId: clientProfile.google_calendar_id || undefined,
        eventId: booking.client_calendar_event_id,
      });
    } catch (err) {
      logger.error('Failed to delete client calendar event', { bookingId, error: err });
    }
  }

  if (booking.stylist_calendar_event_id && stylistProfile?.google_refresh_token) {
    try {
      const oauth = getOAuth2Client(stylistProfile.google_refresh_token);
      await deleteEventWithRetry({
        oauth2Client: oauth,
        calendarId: stylistProfile.google_calendar_id || undefined,
        eventId: booking.stylist_calendar_event_id,
      });
    } catch (err) {
      logger.error('Failed to delete stylist calendar event', { bookingId, error: err });
    }
  }

  await directus.request(updateItem('bookings', bookingId, {
    calendar_integration_status: 'cancelled',
    client_calendar_event_id: null,
    stylist_calendar_event_id: null,
  } as any));
}
