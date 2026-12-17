import { NextRequest, NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { fetch, FormData } from 'node-fetch-native';
import { createDirectus, rest } from '@directus/sdk';

// Environment variables
const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET || process.env.VITE_CLERK_WEBHOOK_SECRET || '';
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || process.env.DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN || process.env.DIRECTUS_TOKEN || '';

if (!WEBHOOK_SECRET) {
  throw new Error('Please add CLERK_WEBHOOK_SECRET to environment variables');
}

if (!DIRECTUS_TOKEN) {
  throw new Error('Please add VITE_DIRECTUS_TOKEN to environment variables');
}

// Initialize Directus
const directus = createDirectus(DIRECTUS_URL)
  .with(rest({ token: DIRECTUS_TOKEN }));

// In-memory event tracking for idempotency
const processedEvents = new Map<string, { processed: boolean; timestamp: number }>();
const EVENT_EXPIRY_MS = 24 * 60 * 60 * 1000;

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

async function uploadClerkImageToDirectus(clerkImageUrl: string): Promise<string | null> {
  if (!clerkImageUrl) return null;
  try {
    const imageRes = await fetch(clerkImageUrl);
    if (!imageRes.ok) return null;
    const imageBuffer = Buffer.from(await imageRes.arrayBuffer());
    const form = new FormData();
    form.append('file', new Blob([imageBuffer]), 'profile.jpg');
    const uploadRes = await fetch('https://api.strandlyeu.com/files', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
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

async function directusRequest(endpoint: string, options: any = {}) {
  const response = await fetch(`${DIRECTUS_URL}${endpoint}`, {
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
    const error = new Error(`Directus API error: ${response.status} - ${errorMessage}`) as any;
    error.response = { status: response.status, data: errorData, text: errorText };
    error.errors = errorData.errors || [];
    throw error;
  }

  return await response.json().catch(() => ({} as any));
}

// Helper function to create users in Directus
async function createDirectusUser(userData: any) {
  try {
    const result = await directusRequest('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return result.data;
  } catch (error: any) {
    console.error('Error creating Directus user:', error);
    throw error;
  }
}

// Helper function to update users in Directus
async function updateDirectusUser(userId: string, userData: any) {
  try {
    const result = await directusRequest(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(userData),
    });
    return result.data;
  } catch (error: any) {
    console.error('Error updating Directus user:', error);
    throw error;
  }
}

// Helper function to get users from Directus
async function getDirectusUser(clerkId: string) {
  try {
    const result = await directusRequest(`/users?filter={ "clerk_id": { "_eq": "${clerkId}" } }`);
    return result.data?.[0] || null;
  } catch (error: any) {
    console.error('Error getting Directus user:', error);
    return null;
  }
}

// Create user profile in Directus
async function createUserProfile(clerkData: any) {
  console.log('Creating user profile:', { clerkId: clerkData.id });

  try {
    const clerkId = clerkData.id;
    const email = clerkData.email_addresses?.[0]?.email_address;
    const firstName = clerkData.first_name || '';
    const lastName = clerkData.last_name || '';
    const profileImage = clerkData.image_url || '';

    // Upload profile image to Directus if available
    let directusImageId: string | null = null;
    if (profileImage) {
      directusImageId = await uploadClerkImageToDirectus(profileImage);
    }

    // Check if user already exists
    const existingUser = await getDirectusUser(clerkId);
    if (existingUser) {
      console.log('User already exists, skipping creation:', clerkId);
      return;
    }

    // Create user in Directus
    const userData: any = {
      clerk_id: clerkId,
      email: email,
      first_name: firstName,
      last_name: lastName,
      status: 'active',
    };

    if (directusImageId) {
      userData.avatar = directusImageId;
    }

    await createDirectusUser(userData);
    console.log('✅ User profile created successfully:', clerkId);
  } catch (error: any) {
    console.error('❌ Error creating user profile:', error);
    throw error;
  }
}

// Update user profile in Directus
async function updateUserProfile(clerkData: any) {
  console.log('Updating user profile:', { clerkId: clerkData.id });

  try {
    const clerkId = clerkData.id;
    const email = clerkData.email_addresses?.[0]?.email_address;
    const firstName = clerkData.first_name || '';
    const lastName = clerkData.last_name || '';
    const profileImage = clerkData.image_url || '';

    // Get existing user
    const existingUser = await getDirectusUser(clerkId);
    if (!existingUser) {
      console.log('User not found, creating instead:', clerkId);
      await createUserProfile(clerkData);
      return;
    }

    // Upload new profile image if changed
    let directusImageId: string | null = existingUser.avatar || null;
    if (profileImage && profileImage !== existingUser.avatar) {
      directusImageId = await uploadClerkImageToDirectus(profileImage);
    }

    // Update user in Directus
    const userData: any = {
      email: email,
      first_name: firstName,
      last_name: lastName,
    };

    if (directusImageId) {
      userData.avatar = directusImageId;
    }

    await updateDirectusUser(existingUser.id, userData);
    console.log('✅ User profile updated successfully:', clerkId);
  } catch (error: any) {
    console.error('❌ Error updating user profile:', error);
    throw error;
  }
}

// Delete user profile from Directus
async function deleteUserProfile(clerkData: any) {
  console.log('Deleting user profile:', { clerkId: clerkData.id });

  try {
    const clerkId = clerkData.id;

    // Get existing user
    const existingUser = await getDirectusUser(clerkId);
    if (!existingUser) {
      console.log('User not found, nothing to delete:', clerkId);
      return;
    }

    // Soft delete (update status)
    await updateDirectusUser(existingUser.id, { status: 'deleted' });
    console.log('✅ User profile deleted successfully:', clerkId);
  } catch (error: any) {
    console.error('❌ Error deleting user profile:', error);
    throw error;
  }
}

// Vercel serverless function handler
export async function POST(req: NextRequest) {
  try {
    const payload = await req.text();
    const headers = Object.fromEntries(req.headers.entries());

    const wh = new Webhook(WEBHOOK_SECRET);
    const evt = wh.verify(payload, {
      'svix-id': headers['svix-id'] as string,
      'svix-timestamp': headers['svix-timestamp'] as string,
      'svix-signature': headers['svix-signature'] as string,
    });

    const eventType = (evt as any).type;
    const data = (evt as any).data;
    const eventId = (evt as any).id;

    console.log(`Webhook received: ${eventType}`, { eventId });

    // Idempotency check
    if (isEventProcessed(eventId)) {
      console.log('Event already processed, skipping:', eventId);
      return NextResponse.json({ success: true, idempotent: true }, { status: 200 });
    }

    switch (eventType) {
      case 'user.created':
        await createUserProfile(data);
        break;
      case 'user.updated':
        await updateUserProfile(data);
        break;
      case 'user.deleted':
        await deleteUserProfile(data);
        break;
      default:
        console.log(`Unhandled event type: ${eventType}`);
    }

    markEventProcessed(eventId);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: any) {
    console.error('Webhook error:', err);
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

// Allow OPTIONS for CORS
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, svix-id, svix-timestamp, svix-signature',
    },
  });
}
