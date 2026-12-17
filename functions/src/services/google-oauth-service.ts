// stripe-server/services/google-oauth-service.ts
import { google } from 'googleapis';
import { createDirectus, rest, staticToken, updateItem } from '@directus/sdk';
import logger from '../utils/logger.js';

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI = 'http://localhost:3000/api/google/oauth/callback',
  DIRECTUS_URL = 'https://api.strandly.com',
  DIRECTUS_TOKEN = '',
} = process.env;

export const oauth2Client = new google.auth.OAuth2(
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI
);

const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.readonly',
  'profile',
  'email'
];

const directus = createDirectus(DIRECTUS_URL).with(rest()).with(staticToken(DIRECTUS_TOKEN));

export const getAuthUrl = (userId: string, state: string) =>
  oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state: JSON.stringify({ userId, state }),
  });

export const generateAuthUrl = ({ state }: { state: string }) =>
  oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state,
  });

export const getTokens = async (code: string) => {
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
};

export const refreshAccessToken = async (refreshToken: string) => {
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  const { credentials } = await oauth2Client.refreshAccessToken();
  return credentials;
};

export const saveTokens = async (userId: string, tokens: any) => {
  try {
    await directus.request(
      updateItem('directus_users', userId, {
        google_refresh_token: tokens.refresh_token,
        google_access_token: tokens.access_token,
        google_token_expiry: tokens.expiry_date,
        google_calendar_integration: true,
      })
    );
    return true;
  } catch (error) {
    logger.error('Error saving Google tokens:', error);
    throw new Error('Failed to save Google tokens');
  }
};

export const getCalendarClient = (accessToken: string) => {
  const client = google.calendar({ version: 'v3', auth: oauth2Client });
  oauth2Client.setCredentials({ access_token: accessToken });
  return client;
};

export const createCalendarEvent = async (accessToken: string, eventData: any) => {
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  oauth2Client.setCredentials({ access_token: accessToken });

  try {
    const event = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: eventData,
      conferenceDataVersion: 1,
    });
    return event.data;
  } catch (error) {
    logger.error('Error creating calendar event:', error);
    throw error;
  }
};

export const handleOAuthCallback = async ({
  code,
  profileId,
}: {
  code: string;
  profileId: number;
}) => {
  const tokens = await getTokens(code);

  if (!tokens.refresh_token) {
    throw new Error('Missing refresh token from Google OAuth response');
  }

  await directus.request(
    updateItem('user_profiles', profileId, {
      google_refresh_token: tokens.refresh_token,
      google_access_token: tokens.access_token,
      google_token_expiry: tokens.expiry_date,
      google_calendar_integration: true,
    })
  );

  return tokens;
};