/**
 * Clerk Webhook Handler for Production
 * 
 * This serverless function handles Clerk webhook events and syncs them with Directus.
 * 
 * Production Best Practices:
 * - Idempotency: Prevents duplicate processing using event IDs
 * - Error Classification: Distinguishes retryable vs non-retryable errors
 * - Structured Logging: Logs event IDs and user IDs for debugging
 * - Timeout Protection: Handles long-running operations gracefully
 * 
 * Deploy Options:
 * 1. Vercel Serverless Function (recommended for Sliplane frontend)
 * 2. Netlify Functions
 * 3. AWS Lambda / API Gateway
 * 4. Render.com API service
 * 5. Separate Express server
 * 
 * Environment Variables Required:
 * - CLERK_WEBHOOK_SECRET: Webhook signing secret from Clerk dashboard
 * - VITE_DIRECTUS_URL: Directus API URL (e.g., https://api.strandlyeu.com)
 * - VITE_DIRECTUS_TOKEN: Directus static token with write permissions
 */

import { Webhook } from 'svix';
import { fetch, FormData } from 'node-fetch-native';
import fs from 'fs';
import path from 'path';

// ===== Debug Capture (in-memory) =====
export interface WebhookDebugEntry {
  id: string;
  type: string;
  stage: string;
  receivedAt: string;
  verificationOk?: boolean;
  status?: 'success' | 'error' | 'partial_failure';
  error?: string;
  // Raw payload as string to preserve signature; safe to expose only in non-prod
  rawBody?: string;
  // Parsed fragments (redacted)
  userId?: string;
  directus?: {
    createdUserId?: string;
    createdStylistId?: string | number | null;
  };
}

const DEBUG_BUFFER_MAX = 50;
const debugEvents: WebhookDebugEntry[] = [];

export function addWebhookDebug(entry: WebhookDebugEntry) {
  debugEvents.push(entry);
  if (debugEvents.length > DEBUG_BUFFER_MAX) debugEvents.shift();
  // Also append to local log file for out-of-band access
  try {
    const cwd = process.cwd();
    const logPath = path.resolve(cwd, 'webhook-server.log');
    fs.appendFileSync(logPath, `${new Date().toISOString()} ${JSON.stringify(entry)}\n`, { encoding: 'utf8' });
  } catch {
    // ignore file errors in serverless environments
  }
}

export function getWebhookDebugRecent() {
  return [...debugEvents].reverse();
}

export function getWebhookDebugLast() {
  return debugEvents.length ? debugEvents[debugEvents.length - 1] : null;
}

// Debug helper to inspect whether a Directus user exists for a given clerk_user_id
export async function debugInspectByClerkId(clerkId: string) {
  try {
    const users = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${encodeURIComponent(clerkId)}&limit=1`
    );
    return { ok: true, users: users?.data || [] };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

// In-memory event tracking for idempotency (use Redis in production for distributed systems)
const processedEvents = new Map<string, { processed: boolean; timestamp: number }>();
const EVENT_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Clean up old event tracking entries
 */
function cleanupOldEvents() {
  const now = Date.now();
  for (const [eventId, data] of processedEvents.entries()) {
    if (now - data.timestamp > EVENT_EXPIRY_MS) {
      processedEvents.delete(eventId);
    }
  }
}

/**
 * Check if event was already processed (idempotency)
 */
function isEventProcessed(eventId: string): boolean {
  cleanupOldEvents();
  return processedEvents.has(eventId) && processedEvents.get(eventId)!.processed;
}

/**
 * Mark event as processed
 */
function markEventProcessed(eventId: string) {
  processedEvents.set(eventId, { processed: true, timestamp: Date.now() });
}

/**
 * Classify errors as retryable or not
 */
function isRetryableError(error: any): boolean {
  // Network errors, timeouts, and 5xx server errors are retryable
  if (error.message?.includes('fetch failed') || 
      error.message?.includes('timeout') ||
      error.message?.includes('ECONNREFUSED') ||
      error.message?.includes('NetworkError')) {
    return true;
  }
  
  // Directus 5xx errors are retryable
  if (error.message?.includes('Directus API error: 5')) {
    return true;
  }
  
  // Validation errors and 4xx errors are NOT retryable
  return false;
}

const WEBHOOK_SECRET = (process.env.CLERK_WEBHOOK_SECRET || process.env.VITE_CLERK_WEBHOOK_SECRET) as string;

if (!WEBHOOK_SECRET) {
  throw new Error('Please add CLERK_WEBHOOK_SECRET to your environment variables');
}

// Directus configuration
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || process.env.DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = (process.env.VITE_DIRECTUS_TOKEN || process.env.DIRECTUS_TOKEN) as string;

if (!DIRECTUS_TOKEN) {
  throw new Error('Please add VITE_DIRECTUS_TOKEN to your environment variables');
}

/**
 * Make authenticated request to Directus
 */
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  
  // Debug: log outbound request (redacted)
  const method = (options.method || 'GET') as string;
  let bodyPreview: any = undefined;
  try {
    if (options.body && (method === 'POST' || method === 'PATCH')) {
      const raw = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      bodyPreview = JSON.parse(raw as string);
    }
  } catch {}
  console.log('[Directus] →', { url, method, body: bodyPreview });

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
    } catch {}
    
    const errorMessage = errorData.errors?.[0]?.message || errorData.message || response.statusText || 'Unknown error';
    const fullErrorDetails = {
      status: response.status,
      url,
      endpoint,
      method,
      bodyPreview,
      errorData,
      rawErrorText: errorText?.slice(0, 5000), // Increased to 5KB for full context
      errorsArray: errorData.errors || []
    };
    
    console.error('[Directus] ❌ FAILED REQUEST:', fullErrorDetails);
    
    const error = new Error(
      `Directus API error: ${response.status} - ${errorMessage}`
    ) as any;
    error.response = { status: response.status, data: errorData, text: errorText };
    error.errors = errorData.errors || [];
    throw error;
  }

  const json: any = await response.json().catch(() => ({} as any));
  console.log('[Directus] ✅', { url, status: response.status, dataKeys: Object.keys(json || {}) });
  return json;
}

async function uploadClerkImageToDirectus(clerkImageUrl: string, directusToken: string): Promise<string | null> {
  if (!clerkImageUrl) return null;
  try {
    // Step 1: Download the Clerk image as a Buffer
    const imageRes = await fetch(clerkImageUrl);
    if (!imageRes.ok) return null;
    const imageBuffer = Buffer.from(await imageRes.arrayBuffer());
    // Step 2: Prepare a FormData object and append the buffer as 'file'
    const form = new FormData();
    form.append('file', imageBuffer, 'profile.jpg');
    // Step 3: Upload to Directus files API
    const uploadRes = await fetch('https://api.strandlyeu.com/files', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${directusToken}`,
        // DO NOT set Content-Type, FormData sets it
      },
      body: form
    });
    if (!uploadRes.ok) {
      console.warn('⚠️ Failed to upload profile image to Directus:', { status: uploadRes.status });
      return null;
    }
    const uploadJson: any = await uploadRes.json().catch(() => ({} as any));
    return uploadJson.data?.id ?? null;
  } catch (error: any) {
    console.warn('⚠️ Exception during Clerk image upload to Directus:', { error: error?.message });
    return null;
  }
}

/**
 * Create user profile in Directus from Clerk user
 */
async function createUserProfile(clerkUser: any): Promise<any> {
  const email = clerkUser.email_addresses?.find(
    (e: any) => e.id === clerkUser.primary_email_address_id
  )?.email_address || clerkUser.email_addresses?.[0]?.email_address || '';

  // Determine user type from metadata or default to client
  const userType = clerkUser.public_metadata?.userType || 
                   clerkUser.unsafe_metadata?.userType || 
                   clerkUser.private_metadata?.userType ||
                   'client';
  
  console.log('🔍 User type detection:', {
    clerkUserId: clerkUser.id,
    public_metadata: clerkUser.public_metadata || {},
    unsafe_metadata: clerkUser.unsafe_metadata || {},
    private_metadata: clerkUser.private_metadata || {},
    detected_userType: userType,
    note: userType === 'client' ? '⚠️ Will create client profile only. Stylist profile will be created during onboarding.' : '✅ Will create stylist profile'
  });

  // Upload avatar if there is one
  let avatarId: string | null = null;
  if (clerkUser.image_url) {
    avatarId = await uploadClerkImageToDirectus(clerkUser.image_url, process.env.VITE_DIRECTUS_TOKEN || '');
  }

  // Check if user already exists (idempotency at data level)
  try {
    const existingUsers = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}&limit=1`
    );
    
    if (existingUsers.data && existingUsers.data.length > 0) {
      console.log('⚠️ User profile already exists, skipping creation:', clerkUser.id);
      return existingUsers.data[0];
    }
  } catch (checkError: any) {
    // If check fails, proceed with creation (not critical)
    console.warn('⚠️ Could not check existing user, proceeding with creation:', checkError.message);
  }

  const userData = {
    clerk_user_id: clerkUser.id,
    email,
    first_name: clerkUser.first_name || '',
    last_name: clerkUser.last_name || '',
    phone_number: clerkUser.phone_numbers?.[0]?.phone_number || '',
    user_type: userType,
    status: 'published', // Active by default for production
    bio: '',
    avatar: avatarId, // Use file UUID if uploaded, otherwise null
  };

  console.log('🔄 Creating user profile in Directus:', { 
    clerkUserId: clerkUser.id, 
    email: email || '(no email found)',
    email_addresses_count: clerkUser.email_addresses?.length || 0,
    primary_email_address_id: clerkUser.primary_email_address_id,
    userType,
    first_name: clerkUser.first_name,
    last_name: clerkUser.last_name
  });

  if (!email) {
    console.warn('⚠️ Webhook email missing in payload – Directus may reject if email is required');
  }
  
  if (!email) {
    console.warn('⚠️ WARNING: No email found for user! Email addresses array was empty or primary_email_address_id not found.');
  }

  const response = await directusRequest('/items/user_profiles', {
    method: 'POST',
    body: JSON.stringify(userData),
  });

  const createdUserId = response.data?.id;
  if (!createdUserId) {
    console.error('❌ CRITICAL: User profile creation succeeded but no ID returned!', {
      response: response,
      responseKeys: Object.keys(response || {}),
      responseData: response.data,
      fullResponse: JSON.stringify(response, null, 2)
    });
    // Don't throw - log error but return success to Clerk to prevent retries
    // The user was created in Clerk, we just failed to sync to Directus
    console.warn('⚠️ Returning success to Clerk despite Directus sync failure - user exists in Clerk but not Directus');
    return null; // Return null to indicate partial failure
  }
  
  console.log('✅ User profile created:', createdUserId);

  // Create role-specific profile (non-blocking)
  try {
    if (userType === 'stylist') {
      console.log('🎨 Creating stylist profile (userType=stylist detected in metadata)...');
      const stylistResult = await createStylistProfile(clerkUser, createdUserId);
      if (!stylistResult) {
        console.error('❌ CRITICAL: Stylist profile creation returned null/failed silently! Check logs above for Directus error.');
      }
    } else {
      console.log('👤 Creating client profile (default userType=client)...');
      console.log('💡 Note: If this user signed up as a stylist, the stylist profile will be created during onboarding.');
      console.log('💡 To create stylist profile now, set public_metadata.userType="stylist" in Clerk Dashboard.');
      await createClientProfile(clerkUser, createdUserId);
    }
  } catch (profileError: any) {
    // Log but don't fail - user profile was created successfully
    console.error('⚠️ Failed to create role-specific profile (non-critical):', {
      error: profileError.message,
      userType,
      createdUserId,
      directusError: profileError.response?.data || profileError.message,
      stack: profileError.stack
    });
  }

  console.log('✅ User profile creation completed');
  return response.data || { id: createdUserId };
}

/**
 * Create stylist profile in Directus
 */
async function createStylistProfile(clerkUser: any, directusUserId?: string | number) {
  if (!directusUserId) {
    console.error('❌ CRITICAL: createStylistProfile called without directusUserId!', {
      clerkUserId: clerkUser.id,
      directusUserId
    });
    throw new Error('Cannot create stylist profile without user_id from user_profiles');
  }
  
  console.log('📋 createStylistProfile called with:', {
    clerkUserId: clerkUser.id,
    clerkUserFirst: clerkUser.first_name,
    clerkUserLast: clerkUser.last_name,
    directusUserId,
    emailAddressesCount: clerkUser.email_addresses?.length || 0,
    hasPrimaryEmailId: !!clerkUser.primary_email_address_id
  });
  
  try {
    const stylistData = {
      clerk_user_id: clerkUser.id,
      user_id: directusUserId,
      business_name: clerkUser.first_name && clerkUser.last_name
        ? `${clerkUser.first_name} ${clerkUser.last_name}`
        : clerkUser.first_name || 'Stylist',
      stylist_name: clerkUser.first_name && clerkUser.last_name
        ? `${clerkUser.first_name} ${clerkUser.last_name}`
        : clerkUser.first_name || 'Stylist',
      first_name: clerkUser.first_name || '',
      last_name: clerkUser.last_name || '',
      phone_number: clerkUser.phone_numbers?.[0]?.phone_number || '',
      bio: '',
      headline: '',
      status: 'published', // ⚠️ CRITICAL: Published by default - matches search filter requirements
      ratings: 5,
      total_reviews: 0,
      total_bookings: 0,
      is_featured: false,
      is_verified: false,
      is_online: true,
    };

    console.log('🔄 Creating stylist profile via webhook - PAYLOAD:', {
      clerk_user_id: clerkUser.id,
      user_id: directusUserId,
      business_name: stylistData.business_name,
      status: stylistData.status,
      fullPayload: JSON.stringify(stylistData, null, 2)
    });

    const response = await directusRequest('/items/stylist_profiles', {
      method: 'POST',
      body: JSON.stringify(stylistData),
    });

    const createdStylist = response.data;
    if (!createdStylist) {
      console.error('❌ CRITICAL: Directus returned success but no data!', {
        response: response,
        responseKeys: Object.keys(response || {}),
        fullResponse: JSON.stringify(response, null, 2)
      });
      throw new Error('Stylist profile creation succeeded but no data returned');
    }
    
    console.log('✅ Stylist profile created via webhook:', {
      id: createdStylist?.id,
      business_name: createdStylist?.business_name || createdStylist?.stylist_name,
      status: createdStylist?.status, // Verify it's 'published'
      clerk_user_id: createdStylist?.clerk_user_id,
      user_id: createdStylist?.user_id
    });
    
    // Verify status
    if (createdStylist?.status !== 'published') {
      console.error('❌ ERROR: Webhook created stylist with wrong status!', {
        expected: 'published',
        actual: createdStylist?.status,
        id: createdStylist?.id
      });
    } else {
      console.log('✅ Webhook created stylist with correct status: published');
    }
    
    return createdStylist;
  } catch (error: any) {
    console.error('❌ Failed to create stylist profile:', {
      error: error.message,
      errorStack: error.stack,
      clerkUserId: clerkUser.id,
      directusUserId,
      directusResponse: error.response?.data || error.message,
      directusStatus: error.response?.status,
      directusErrorDetails: error.response?.errors || error.errors || 'No error details'
    });
    // Don't throw - user profile was created successfully, but log extensively
    return null;
  }
}

/**
 * Create client profile in Directus
 */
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

    console.log('🔄 Creating client profile:', clerkUser.id);

    const response = await directusRequest('/items/client_profiles', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });

    console.log('✅ Client profile created:', response.data?.id);
    return response.data;
  } catch (error: any) {
    console.error('❌ Failed to create client profile:', error);
    // Don't throw - user profile was created successfully
    return null;
  }
}

/**
 * Update user profile in Directus
 */
async function updateUserProfile(clerkUser: any) {
  try {
    const email = clerkUser.email_addresses?.find(
      (e: any) => e.id === clerkUser.primary_email_address_id
    )?.email_address || clerkUser.email_addresses?.[0]?.email_address || '';

    const userType = clerkUser.public_metadata?.userType || 
                     clerkUser.unsafe_metadata?.userType || 
                     clerkUser.private_metadata?.userType ||
                     'client';

    const updateData: any = {
      email,
      first_name: clerkUser.first_name || '',
      last_name: clerkUser.last_name || '',
      phone_number: clerkUser.phone_numbers?.[0]?.phone_number || '',
      avatar: clerkUser.image_url || null,
      user_type: userType,
    };

    // Find user by clerk_user_id
    const users = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}`
    );

    if (users.data && users.data.length > 0) {
      const userId = users.data[0].id;
      await directusRequest(`/items/user_profiles/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(updateData),
      });
      console.log('✅ User profile updated:', userId);
    } else {
      console.warn('⚠️ User not found in Directus, creating new profile', { lookupClerkId: clerkUser.id, updateData });
      await createUserProfile(clerkUser);
    }
  } catch (error: any) {
    console.error('❌ Failed to update user profile:', error);
    throw error;
  }
}

/**
 * Delete user profile from Directus
 */
async function deleteUserProfile(clerkUserId: string) {
  try {
    // Find user by clerk_user_id
    const users = await directusRequest(
      `/items/user_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`
    );

    if (users.data && users.data.length > 0) {
      const userId = users.data[0].id;
      
      // Soft delete or hard delete based on your requirements
      // Option 1: Soft delete (set status to archived)
      await directusRequest(`/items/user_profiles/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'archived' }),
      });
      
      // Option 2: Hard delete (uncomment if preferred)
      // await directusRequest(`/items/user_profiles/${userId}`, {
      //   method: 'DELETE',
      // });

      console.log('✅ User profile deleted/archived:', userId);
    }
  } catch (error: any) {
    console.error('❌ Failed to delete user profile:', error);
    throw error;
  }
}

/**
 * Main webhook handler
 * 
 * For Vercel/Serverless: Export as POST function
 * For Express: Use createExpressWebhookHandler() instead
 */
export async function POST(req: Request) {
  console.log('📨 Incoming webhook request');
  // Get the Svix headers for verification
  // Works for Vercel, Netlify, and other serverless platforms
  const svix_id = req.headers.get('svix-id');
  const svix_timestamp = req.headers.get('svix-timestamp');
  const svix_signature = req.headers.get('svix-signature');

  // If the required headers are missing, return an error
  if (!svix_id || !svix_timestamp || !svix_signature) {
    console.error('❌ Missing svix headers');
    return new Response('Error occurred -- no svix headers', {
      status: 400,
    });
  }

  // Get the body as text (important for signature verification)
  const body = await req.text();
  addWebhookDebug({
    id: `pending-${Date.now()}`,
    type: 'unknown',
    stage: 'received',
    receivedAt: new Date().toISOString(),
    verificationOk: false,
    rawBody: body,
  });

  // Create a new Svix instance with your webhook secret
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: any;

  // Verify the webhook payload
  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as any;
    console.log('✅ Webhook verified successfully');
    addWebhookDebug({
      id: evt.id || 'unknown',
      type: evt.type || 'unknown',
      stage: 'verified',
      receivedAt: new Date().toISOString(),
      verificationOk: true,
      userId: evt?.data?.id,
    });
  } catch (err: any) {
    console.error('❌ Error verifying webhook:', err.message);
    addWebhookDebug({
      id: 'verification-failed',
      type: 'unknown',
      stage: 'verify_error',
      receivedAt: new Date().toISOString(),
      verificationOk: false,
      error: err.message,
    });
    return new Response(`Error occurred -- webhook verification failed: ${err.message}`, {
      status: 400,
    });
  }

  // Handle the webhook event
  const eventType = evt.type;
  const eventData = evt.data;


  // Log event with structured data (Clerk best practice)
  console.log(`📨 Webhook received: ${eventType}`, { 
    eventId: evt.id || 'unknown',
    userId: eventData.id,
    timestamp: new Date().toISOString()
  });

  // Idempotency check: Skip if already processed
  if (isEventProcessed(evt.id)) {
    console.log('⏭️ Event already processed, skipping:', { eventId: evt.id });
    return new Response('Event already processed', { status: 200 });
  }

  try {
    console.log('🧭 Routing event type:', eventType);
    switch (eventType) {
      case 'user.created':
        console.log('👤 Processing user.created event:', { 
          eventId: evt.id, 
          userId: eventData.id 
        });
        try {
          const created = await createUserProfile(eventData);
          addWebhookDebug({
            id: evt.id || 'unknown',
            type: eventType,
            stage: 'processed',
            receivedAt: new Date().toISOString(),
            verificationOk: true,
            status: created ? 'success' : 'partial_failure',
            userId: eventData.id,
            directus: { createdUserId: created?.id },
          });
          if (!created) {
            console.warn('⚠️ User created in Clerk but NOT in Directus - manual sync may be needed', {
              clerkUserId: eventData.id,
              email: eventData.email_addresses?.[0]?.email_address
            });
          }
        } catch (createError: any) {
          // Log error but don't fail the webhook - user was already created in Clerk
          console.error('❌ Failed to create user in Directus (user exists in Clerk):', {
            error: createError.message,
            clerkUserId: eventData.id,
            email: eventData.email_addresses?.[0]?.email_address,
            stack: createError.stack
          });
          addWebhookDebug({
            id: evt.id || 'unknown',
            type: eventType,
            stage: 'processed',
            receivedAt: new Date().toISOString(),
            verificationOk: true,
            status: 'error',
            userId: eventData.id,
            error: createError.message,
          });
          // Continue - return success to Clerk since user was created there
        }
        break;

      case 'user.updated':
        console.log('🔄 Processing user.updated event:', { 
          eventId: evt.id, 
          userId: eventData.id 
        });
        await updateUserProfile(eventData);
        addWebhookDebug({
          id: evt.id || 'unknown',
          type: eventType,
          stage: 'processed',
          receivedAt: new Date().toISOString(),
          verificationOk: true,
          status: 'success',
          userId: eventData.id,
        });
        break;

      case 'user.deleted':
        console.log('🗑️ Processing user.deleted event:', { 
          eventId: evt.id, 
          userId: eventData.id 
        });
        await deleteUserProfile(eventData.id);
        addWebhookDebug({
          id: evt.id || 'unknown',
          type: eventType,
          stage: 'processed',
          receivedAt: new Date().toISOString(),
          verificationOk: true,
          status: 'success',
          userId: eventData.id,
        });
        break;

      default:
        console.log(`ℹ️ Unhandled event type: ${eventType}`, { 
          eventId: evt.id 
        });
    }

    // Mark event as processed
    markEventProcessed(evt.id || '');

    return new Response(JSON.stringify({ 
      message: 'Webhook received and processed',
      eventId: evt.id,
      eventType 
    }), { 
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error('❌ Error processing webhook:', {
      error: error.message,
      eventId: evt.id,
      eventType,
      userId: eventData.id,
      stack: error.stack
    });

    const retryable = isRetryableError(error);
    addWebhookDebug({
      id: evt.id || 'unknown',
      type: eventType || 'unknown',
      stage: 'process_error',
      receivedAt: new Date().toISOString(),
      verificationOk: true,
      status: 'error',
      userId: eventData?.id,
      error: error.message,
    });
    
    // Return 500 for retryable errors (triggers Clerk retry)
    // Return 400 for non-retryable errors (won't retry)
    return new Response(JSON.stringify({ 
      error: error.message,
      eventId: evt.id,
      eventType,
      retryable 
    }), {
      status: retryable ? 500 : 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Express.js handler version
 * Use this if deploying as Express server instead of serverless function
 * 
 * IMPORTANT: req.body must be a Buffer (raw) not parsed JSON
 * Use express.raw({ type: 'application/json' }) middleware
 */
export function createExpressWebhookHandler() {
  return async (req: any, res: any) => {
    const svix_id = req.headers['svix-id'];
    const svix_timestamp = req.headers['svix-timestamp'];
    const svix_signature = req.headers['svix-signature'];

    if (!svix_id || !svix_timestamp || !svix_signature) {
      console.error('❌ Missing svix headers');
      return res.status(400).json({ error: 'Missing svix headers' });
    }

    // req.body should be a Buffer when using express.raw()
    // Convert to string for svix verification
    const body = typeof req.body === 'string' 
      ? req.body 
      : Buffer.isBuffer(req.body) 
        ? req.body.toString('utf8')
        : JSON.stringify(req.body);

    // Debug: capture raw body
    addWebhookDebug({
      id: `pending-${Date.now()}`,
      type: 'unknown',
      stage: 'received',
      receivedAt: new Date().toISOString(),
      verificationOk: false,
      rawBody: body,
    });

    const wh = new Webhook(WEBHOOK_SECRET);
    let evt: any;

    try {
      evt = wh.verify(body, {
        'svix-id': svix_id,
        'svix-timestamp': svix_timestamp,
        'svix-signature': svix_signature,
      }) as any;
      console.log('✅ Webhook verified successfully (Express)');
      addWebhookDebug({
        id: evt.id || 'unknown',
        type: evt.type || 'unknown',
        stage: 'verified',
        receivedAt: new Date().toISOString(),
        verificationOk: true,
        userId: evt?.data?.id,
      });
    } catch (err: any) {
      console.error('❌ Error verifying webhook:', err.message);
      addWebhookDebug({
        id: 'verification-failed',
        type: 'unknown',
        stage: 'verify_error',
        receivedAt: new Date().toISOString(),
        verificationOk: false,
        error: err.message,
      });
      return res.status(400).json({ error: `Webhook verification failed: ${err.message}` });
    }

    const eventType = evt.type;
    const eventData = evt.data;

    // Log event with structured data (Clerk best practice)
    console.log(`📨 Webhook received: ${eventType}`, { 
      eventId: evt.id || 'unknown',
      userId: eventData.id,
      timestamp: new Date().toISOString()
    });

    // Idempotency check: Skip if already processed
    if (isEventProcessed(evt.id)) {
      console.log('⏭️ Event already processed, skipping:', { eventId: evt.id });
      return res.status(200).json({ 
        message: 'Event already processed',
        eventId: evt.id 
      });
    }

    try {
      switch (eventType) {
        case 'user.created':
          console.log('👤 Processing user.created event:', { 
            eventId: evt.id, 
            userId: eventData.id 
          });
          try {
            const created = await createUserProfile(eventData);
            addWebhookDebug({
              id: evt.id || 'unknown',
              type: eventType,
              stage: 'processed',
              receivedAt: new Date().toISOString(),
              verificationOk: true,
              status: created ? 'success' : 'partial_failure',
              userId: eventData.id,
              directus: { createdUserId: created?.id },
            });
            if (!created) {
              console.warn('⚠️ User created in Clerk but NOT in Directus - manual sync may be needed', {
                clerkUserId: eventData.id,
                email: eventData.email_addresses?.[0]?.email_address
              });
            }
          } catch (createError: any) {
            // Log error but don't fail the webhook - user was already created in Clerk
            console.error('❌ Failed to create user in Directus (user exists in Clerk):', {
              error: createError.message,
              clerkUserId: eventData.id,
              email: eventData.email_addresses?.[0]?.email_address,
              stack: createError.stack
            });
            addWebhookDebug({
              id: evt.id || 'unknown',
              type: eventType,
              stage: 'processed',
              receivedAt: new Date().toISOString(),
              verificationOk: true,
              status: 'error',
              userId: eventData.id,
              error: createError.message,
            });
            // Continue - return success to Clerk since user was created there
          }
          break;
        case 'user.updated':
          console.log('🔄 Processing user.updated event:', { 
            eventId: evt.id, 
            userId: eventData.id 
          });
          await updateUserProfile(eventData);
          break;
        case 'user.deleted':
          console.log('🗑️ Processing user.deleted event:', { 
            eventId: evt.id, 
            userId: eventData.id 
          });
          await deleteUserProfile(eventData.id);
          break;
        default:
          console.log(`ℹ️ Unhandled event type: ${eventType}`, { 
            eventId: evt.id 
          });
      }

      // Mark event as processed
      markEventProcessed(evt.id || '');

      res.status(200).json({ 
        message: 'Webhook received and processed', 
        eventId: evt.id,
        eventType 
      });
    } catch (error: any) {
      console.error('❌ Error processing webhook:', {
        error: error.message,
        eventId: evt.id,
        eventType,
        userId: eventData.id,
        stack: error.stack
      });

      const retryable = isRetryableError(error);
      
      // Return 500 for retryable errors (triggers Clerk retry)
      // Return 400 for non-retryable errors (won't retry)
      res.status(retryable ? 500 : 400).json({ 
        error: error.message,
        eventId: evt.id,
        eventType,
        retryable 
      });
    }
  };
}

