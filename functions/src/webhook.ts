import { Request, Response } from 'express';
import * as functions from 'firebase-functions';
import { Webhook } from 'svix';
import { fetch, FormData } from 'node-fetch-native';

// Debug capture (in-memory)
interface WebhookDebugEntry {
  id: string;
  type: string;
  stage: string;
  receivedAt: string;
  verificationOk?: boolean;
  status?: 'success' | 'error' | 'partial_failure';
  error?: string;
  userId?: string;
  directus?: {
    createdUserId?: string;
    createdStylistId?: string | number | null;
  };
}

const DEBUG_BUFFER_MAX = 50;
const debugEvents: WebhookDebugEntry[] = [];

function addWebhookDebug(entry: WebhookDebugEntry) {
  debugEvents.push(entry);
  if (debugEvents.length > DEBUG_BUFFER_MAX) debugEvents.shift();
}

// In-memory event tracking for idempotency
const processedEvents = new Map<string, { processed: boolean; timestamp: number }>();
const EVENT_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

function cleanupOldEvents() {
  const now = Date.now();
  for (const [eventId, data] of processedEvents.entries()) {
    if (now - data.timestamp > EVENT_EXPIRY_MS) {
      processedEvents.delete(eventId);
    }
  }
}

function isEventProcessed(eventId: string): boolean {
  cleanupOldEvents();
  return processedEvents.has(eventId) && processedEvents.get(eventId)!.processed;
}

function markEventProcessed(eventId: string) {
  processedEvents.set(eventId, { processed: true, timestamp: Date.now() });
}

// Environment variables
const WEBHOOK_SECRET = (process.env.CLERK_WEBHOOK_SECRET || process.env.VITE_CLERK_WEBHOOK_SECRET) as string;
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || process.env.DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = (process.env.VITE_DIRECTUS_TOKEN || process.env.DIRECTUS_TOKEN) as string;

if (!WEBHOOK_SECRET) {
  throw new Error('Please add CLERK_WEBHOOK_SECRET to your environment variables');
}

if (!DIRECTUS_TOKEN) {
  throw new Error('Please add VITE_DIRECTUS_TOKEN to your environment variables');
}

/**
 * Make authenticated request to Directus
 */
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;

  const method = (options.method || 'GET') as string;
  let bodyPreview: any = undefined;
  try {
    if (options.body && (method === 'POST' || method === 'PATCH')) {
      const raw = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      bodyPreview = JSON.parse(raw as string);
    }
  } catch { }
  functions.logger.info('[Directus] →', { url, method, body: bodyPreview });

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    let errorData: any = {};
    try {
      errorData = errorText ? JSON.parse(errorText) : {};
    } catch { }

    const errorMessage = errorData.errors?.[0]?.message || errorData.message || response.statusText || 'Unknown error';
    const fullErrorDetails = {
      status: response.status,
      url,
      endpoint,
      method,
      bodyPreview,
      errorData,
      rawErrorText: errorText?.slice(0, 5000),
      errorsArray: errorData.errors || []
    };

    functions.logger.error('[Directus] ❌ FAILED REQUEST:', fullErrorDetails);

    const error = new Error(
      `Directus API error: ${response.status} - ${errorMessage}`
    ) as any;
    error.response = { status: response.status, data: errorData, text: errorText };
    error.errors = errorData.errors || [];
    throw error;
  }

  const json: any = await response.json().catch(() => ({} as any));
  functions.logger.info('[Directus] ✅', { url, status: response.status, dataKeys: Object.keys(json || {}) });
  return json;
}

async function uploadClerkImageToDirectus(clerkImageUrl: string, directusToken: string): Promise<string | null> {
  if (!clerkImageUrl) return null;
  try {
    const imageRes = await fetch(clerkImageUrl);
    if (!imageRes.ok) return null;
    const imageBuffer = Buffer.from(await imageRes.arrayBuffer());
    const form = new FormData();
    form.append('file', imageBuffer, 'profile.jpg');
    const uploadRes = await fetch('https://api.strandlyeu.com/files', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${directusToken}`,
      },
      body: form
    });
    if (!uploadRes.ok) {
      functions.logger.warn('⚠️ Failed to upload profile image to Directus:', { status: uploadRes.status });
      return null;
    }
    const uploadJson: any = await uploadRes.json().catch(() => ({} as any));
    return uploadJson.data?.id ?? null;
  } catch (error: any) {
    functions.logger.warn('⚠️ Exception during Clerk image upload to Directus:', { error: error?.message });
    return null;
  }
}

async function createUserProfile(clerkUser: any): Promise<any> {
  const email = clerkUser.email_addresses?.find(
    (e: any) => e.id === clerkUser.primary_email_address_id
  )?.email_address || clerkUser.email_addresses?.[0]?.email_address || '';

  const userType = clerkUser.public_metadata?.userType ||
    clerkUser.unsafe_metadata?.userType ||
    clerkUser.private_metadata?.userType ||
    'client';

  functions.logger.info('🔍 User type detection:', {
    clerkUserId: clerkUser.id,
    detected_userType: userType,
  });

  let avatarId: string | null = null;
  if (clerkUser.image_url) {
    avatarId = await uploadClerkImageToDirectus(clerkUser.image_url, DIRECTUS_TOKEN);
  }

  try {
    const existingUsers = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}&limit=1`
    );

    if (existingUsers.data && existingUsers.data.length > 0) {
      functions.logger.info('⚠️ User profile already exists, skipping creation:', clerkUser.id);
      return existingUsers.data[0];
    }
  } catch (checkError: any) {
    functions.logger.warn('⚠️ Could not check existing user, proceeding with creation:', checkError.message);
  }

  const userData = {
    clerk_user_id: clerkUser.id,
    email,
    first_name: clerkUser.first_name || '',
    last_name: clerkUser.last_name || '',
    phone_number: clerkUser.phone_numbers?.[0]?.phone_number || '',
    user_type: userType,
    status: 'published',
    bio: '',
    avatar: avatarId,
  };

  functions.logger.info('🔄 Creating user profile in Directus:', {
    clerkUserId: clerkUser.id,
    email: email || '(no email found)',
    userType,
  });

  const response = await directusRequest('/items/user_profiles', {
    method: 'POST',
    body: JSON.stringify(userData),
  });

  const createdUserId = response.data?.id;
  if (!createdUserId) {
    functions.logger.error('❌ CRITICAL: User profile creation succeeded but no ID returned!');
    return null;
  }

  functions.logger.info('✅ User profile created:', createdUserId);

  try {
    if (userType === 'stylist') {
      functions.logger.info('🎨 Creating stylist profile...');
      await createStylistProfile(clerkUser, createdUserId);
    } else {
      functions.logger.info('👤 Creating client profile...');
      await createClientProfile(clerkUser, createdUserId);
    }
  } catch (profileError: any) {
    functions.logger.error('⚠️ Failed to create role-specific profile (non-critical):', profileError.message);
  }

  return response.data || { id: createdUserId };
}

async function createStylistProfile(clerkUser: any, directusUserId?: string | number) {
  if (!directusUserId) {
    throw new Error('Cannot create stylist profile without user_id from user_profiles');
  }

  try {
    const stylistData = {
      clerk_user_id: clerkUser.id,
      user_id: directusUserId,
      business_name: clerkUser.public_metadata?.business_name ||
        clerkUser.unsafe_metadata?.business_name ||
        (clerkUser.first_name && clerkUser.last_name ? `${clerkUser.first_name} ${clerkUser.last_name}` : (clerkUser.first_name || 'Stylist')),
      stylist_name: clerkUser.first_name && clerkUser.last_name
        ? `${clerkUser.first_name} ${clerkUser.last_name}`
        : clerkUser.first_name || 'Stylist',
      first_name: clerkUser.first_name || '',
      last_name: clerkUser.last_name || '',
      phone_number: clerkUser.public_metadata?.phone_number ||
        clerkUser.unsafe_metadata?.phone_number ||
        clerkUser.phone_numbers?.[0]?.phone_number || '',
      bio: clerkUser.public_metadata?.bio || clerkUser.unsafe_metadata?.bio || '',
      headline: clerkUser.public_metadata?.headline ||
        clerkUser.unsafe_metadata?.headline || '',
      status: 'published',
      ratings: 5,
      total_reviews: 0,
      total_bookings: 0,
      is_featured: false,
      is_verified: false,
      is_online: true,
      location_address: clerkUser.public_metadata?.location || clerkUser.unsafe_metadata?.location || '',
      location_latitude: clerkUser.public_metadata?.location_details?.latitude || clerkUser.unsafe_metadata?.location_details?.latitude || null,
      location_longitude: clerkUser.public_metadata?.location_details?.longitude || clerkUser.unsafe_metadata?.location_details?.longitude || null,
      years_experience: parseInt((clerkUser.public_metadata?.experience || clerkUser.unsafe_metadata?.experience || '0').replace(/[^0-9]/g, '')) || 0,
      specialities: clerkUser.public_metadata?.specialties || clerkUser.unsafe_metadata?.specialties || [],
      badges: clerkUser.public_metadata?.specialties || clerkUser.unsafe_metadata?.specialties || [],
      social_instagram: clerkUser.public_metadata?.social_instagram || clerkUser.unsafe_metadata?.social_instagram || '',
      social_website: clerkUser.public_metadata?.social_website || clerkUser.unsafe_metadata?.social_website || '',
      social_tiktok: clerkUser.public_metadata?.social_tiktok || clerkUser.unsafe_metadata?.social_tiktok || '',
      account_type: clerkUser.public_metadata?.account_type || clerkUser.unsafe_metadata?.account_type || 'individual',
      business_license: clerkUser.public_metadata?.business_license || clerkUser.unsafe_metadata?.business_license || '',
      availability: {
        monday: { open: "09:00", close: "17:00", closed: false },
        tuesday: { open: "09:00", close: "17:00", closed: false },
        wednesday: { open: "09:00", close: "17:00", closed: false },
        thursday: { open: "09:00", close: "17:00", closed: false },
        friday: { open: "09:00", close: "17:00", closed: false },
        saturday: { open: "09:00", close: "17:00", closed: true },
        sunday: { open: "09:00", close: "17:00", closed: true }
      }
    };

    const response = await directusRequest('/items/stylist_profiles', {
      method: 'POST',
      body: JSON.stringify(stylistData),
    });

    functions.logger.info('✅ Stylist profile created:', response.data?.id);
    return response.data;
  } catch (error: any) {
    functions.logger.error('❌ Failed to create stylist profile:', error.message);
    return null;
  }
}

async function createClientProfile(clerkUser: any, directusUserId?: string) {
  try {
    const clientData = {
      clerk_user_id: clerkUser.id,
      user_id: directusUserId,
      first_name: clerkUser.first_name || '',
      last_name: clerkUser.last_name || '',
      phone_number: clerkUser.phone_numbers?.[0]?.phone_number || '',
      email: clerkUser.email_addresses?.find(
        (e: any) => e.id === clerkUser.primary_email_address_id
      )?.email_address || '',
    };

    const response = await directusRequest('/items/client_profiles', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });

    functions.logger.info('✅ Client profile created:', response.data?.id);
    return response.data;
  } catch (error: any) {
    functions.logger.error('❌ Failed to create client profile:', error.message);
    return null;
  }
}

async function updateUserProfile(clerkUser: any) {
  try {
    const email = clerkUser.email_addresses?.find(
      (e: any) => e.id === clerkUser.primary_email_address_id
    )?.email_address || '';

    const users = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}&limit=1`
    );

    if (users.data && users.data.length > 0) {
      const userId = users.data[0].id;
      await directusRequest(`/items/user_profiles/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          email,
          first_name: clerkUser.first_name || '',
          last_name: clerkUser.last_name || '',
          phone_number: clerkUser.phone_numbers?.[0]?.phone_number || '',
        }),
      });
      functions.logger.info('✅ User profile updated:', userId);
    }
  } catch (error: any) {
    functions.logger.error('❌ Failed to update user profile:', error.message);
  }
}

async function deleteUserProfile(clerkUser: any) {
  try {
    const users = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}&limit=1`
    );

    if (users.data && users.data.length > 0) {
      const userId = users.data[0].id;
      await directusRequest(`/items/user_profiles/${userId}`, {
        method: 'DELETE',
      });
      functions.logger.info('✅ User profile deleted:', userId);
    }
  } catch (error: any) {
    functions.logger.error('❌ Failed to delete user profile:', error.message);
  }
}

export function createWebhookHandler() {
  return async (req: Request, res: Response) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const payload = req.body;
      const headers = req.headers;

      const wh = new Webhook(WEBHOOK_SECRET);
      const evt = wh.verify(payload.toString(), {
        'svix-id': headers['svix-id'] as string,
        'svix-timestamp': headers['svix-timestamp'] as string,
        'svix-signature': headers['svix-signature'] as string,
      });

      const eventType = evt.type;
      const data = evt.data;
      const eventId = evt.id;

      functions.logger.info(`Webhook received: ${eventType}`, { eventId });

      // Idempotency check
      if (isEventProcessed(eventId)) {
        functions.logger.info('Event already processed, skipping:', eventId);
        res.status(200).json({ success: true, idempotent: true });
        return;
      }

      const debugEntry: WebhookDebugEntry = {
        id: eventId,
        type: eventType,
        stage: 'received',
        receivedAt: new Date().toISOString(),
        verificationOk: true,
        userId: data.id,
      };

      addWebhookDebug(debugEntry);

      switch (eventType) {
        case 'user.created':
          await createUserProfile(data);
          debugEntry.status = 'success';
          break;
        case 'user.updated':
          await updateUserProfile(data);
          debugEntry.status = 'success';
          break;
        case 'user.deleted':
          await deleteUserProfile(data);
          debugEntry.status = 'success';
          break;
        default:
          functions.logger.info(`Unhandled event type: ${eventType}`);
      }

      markEventProcessed(eventId);
      addWebhookDebug(debugEntry);

      res.status(200).json({ success: true });
    } catch (err: any) {
      functions.logger.error('Webhook error:', err);
      res.status(400).json({ error: err.message });
    }
  };
}
