import { Webhook } from 'svix';
import { buffer } from 'micro';
import { createDirectus, rest, createItem, updateItem, readItems } from '@directus/sdk';

const directus = createDirectus(process.env.VITE_DIRECTUS_URL).with(rest());

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) {
    throw new Error('Please add CLERK_WEBHOOK_SECRET from Clerk Dashboard to .env or .env.local');
  }

  const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL;
  if (!DIRECTUS_URL) {
    throw new Error('Please add VITE_DIRECTUS_URL to your environment variables');
  }

  const headers = req.headers;
  const svix_id = headers['svix-id'] as string;
  const svix_timestamp = headers['svix-timestamp'] as string;
  const svix_signature = headers['svix-signature'] as string;

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return res.status(400).json({ error: 'Error occured -- no svix headers' });
  }

  const payload = (await buffer(req)).toString();
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: WebhookEvent;
  try {
    evt = wh.verify(payload, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return res.status(400).json({ 'Error': err });
  }

  try {
    switch (evt.type) {
      case 'user.created':
        await handleUserCreated(evt.data);
        break;
      case 'user.updated':
        await handleUserUpdated(evt.data);
        break;
      case 'user.deleted':
        await handleUserDeleted(evt.data);
        break;
      case 'session.created':
        await handleSessionCreated(evt.data);
        break;
      default:
        console.log(`Unhandled webhook event: ${evt.type}`);
    }
    
    res.status(200).json({ success: true, event: evt.type });
  } catch (error) {
    console.error('Webhook processing failed:', error);
    res.status(500).json({ error: 'Webhook processing failed', details: error.message });
  }
}

/**
 * Handle user creation - Create complete user profile in unified structure
 */
async function handleUserCreated(userData) {
  const { id, email_addresses, first_name, last_name, unsafe_metadata } = userData;
  const email = email_addresses[0].email_address;
  const userType = unsafe_metadata?.userType || 'client';
  
  console.log(`🔄 Creating user: ${email}, type: ${userType}`);

  try {
    // Create unified user with all required fields
    const unifiedUser = await directus.request(createItem('unified_users', {
      id: id, // Use Clerk user ID as primary key
      email: email,
      first_name: first_name,
      last_name: last_name,
      user_type: userType,
      status: 'active',
      created_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      // Client-specific fields
      gender: unsafe_metadata?.gender || null,
      profile_picture_url: unsafe_metadata?.profile_picture_url || null,
      favorite_stylists: [],
      appointment_history: [],
      product_orders: [],
      notification_preferences: {
        email: true,
        sms: false,
        push: true
      },
      language_preference: 'en',
      privacy_settings: {
        profile_visibility: 'public',
        data_sharing: 'limited'
      }
    }));

    // Create role-specific profile
    if (userType === 'stylist') {
      await createStylistProfile(id, userData);
    } else {
      await createClientProfile(id, userData);
    }

    console.log(`✅ Successfully created ${userType} user: ${email}`);
  } catch (error) {
    console.error('❌ User creation failed:', error);
    throw error;
  }
}

/**
 * Create stylist profile with business information
 */
async function createStylistProfile(userId, userData) {
  const { first_name, last_name, unsafe_metadata } = userData;
  
  try {
    // Create stylist profile
    await directus.request(createItem('stylist_profiles', {
      user_id: userId,
      business_name: unsafe_metadata?.business_name || `${first_name} ${last_name} Studio`,
      stylist_name: `${first_name} ${last_name}`,
      years_experience: unsafe_metadata?.years_experience || 0,
      experience_description: unsafe_metadata?.experience_description || 'Professional stylist',
      achievements: [],
      total_bookings: 0,
      is_top_rated: false,
      status: 'pending', // Requires profile completion
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));
    
    // Set up default business hours
    await setupDefaultBusinessHours(userId);
    
    console.log(`✅ Stylist profile created for user: ${userId}`);
  } catch (error) {
    console.error('❌ Stylist profile creation failed:', error);
    throw error;
  }
}

/**
 * Create client profile with preferences
 */
async function createClientProfile(userId, userData) {
  try {
    await directus.request(createItem('client_profiles', {
      user_id: userId,
      preferences: {
        preferred_services: [],
        budget_range: 'medium',
        location_preference: 'nearby'
      },
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    
    console.log(`✅ Client profile created for user: ${userId}`);
  } catch (error) {
    console.error('❌ Client profile creation failed:', error);
    throw error;
  }
}

/**
 * Set up default business hours for stylists
 */
async function setupDefaultBusinessHours(userId) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  try {
    for (const day of days) {
      await directus.request(createItem('stylist_business_hours', {
        stylist_id: userId,
        day_of_week: day,
        is_open: day !== 'Sunday', // Closed on Sunday by default
        opening_time: '09:00:00',
        closing_time: '18:00:00',
        allows_early_requests: false,
        allows_late_requests: false,
        allows_special_day_requests: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
    }
    
    console.log(`✅ Default business hours set up for stylist: ${userId}`);
  } catch (error) {
    console.error('❌ Business hours setup failed:', error);
    throw error;
  }
}

/**
 * Handle user updates - Sync changes from Clerk to Directus
 */
async function handleUserUpdated(userData) {
  const { id, email_addresses, first_name, last_name, unsafe_metadata } = userData;
  const email = email_addresses[0].email_address;
  
  console.log(`🔄 Updating user: ${email}`);

  try {
    // Update unified user
    await directus.request(updateItem('unified_users', id, {
      first_name: first_name,
      last_name: last_name,
      email: email,
      last_login: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    // Update role-specific profile
    const userType = unsafe_metadata?.userType;
    if (userType === 'stylist') {
      await updateStylistProfile(id, userData);
    } else if (userType === 'client') {
      await updateClientProfile(id, userData);
    }

    console.log(`✅ Successfully updated user: ${email}`);
  } catch (error) {
    console.error('❌ User update failed:', error);
    throw error;
  }
}

/**
 * Update stylist profile
 */
async function updateStylistProfile(userId, userData) {
  const { first_name, last_name, unsafe_metadata } = userData;
  
  try {
    await directus.request(updateItem('stylist_profiles', userId, {
      stylist_name: `${first_name} ${last_name}`,
      business_name: unsafe_metadata?.business_name,
      years_experience: unsafe_metadata?.years_experience,
      experience_description: unsafe_metadata?.experience_description,
      updated_at: new Date().toISOString()
    }));
    
    console.log(`✅ Stylist profile updated for user: ${userId}`);
  } catch (error) {
    console.error('❌ Stylist profile update failed:', error);
    throw error;
  }
}

/**
 * Update client profile
 */
async function updateClientProfile(userId, userData) {
  const { unsafe_metadata } = userData;
  
  try {
    await directus.request(updateItem('client_profiles', userId, {
      preferences: unsafe_metadata?.preferences || {},
      updated_at: new Date().toISOString()
    }));
    
    console.log(`✅ Client profile updated for user: ${userId}`);
  } catch (error) {
    console.error('❌ Client profile update failed:', error);
    throw error;
  }
}

/**
 * Handle user deletion - Soft delete with data retention
 */
async function handleUserDeleted(userData) {
  const { id } = userData;
  
  console.log(`🔄 Soft deleting user: ${id}`);

  try {
    // Soft delete unified user
    await directus.request(updateItem('unified_users', id, {
      status: 'inactive',
      updated_at: new Date().toISOString()
    }));

    console.log(`✅ Successfully soft deleted user: ${id}`);
  } catch (error) {
    console.error('❌ User deletion failed:', error);
    throw error;
  }
}

/**
 * Handle session creation - Track login activity
 */
async function handleSessionCreated(sessionData) {
  const { user_id } = sessionData;
  
  console.log(`🔄 Tracking session for user: ${user_id}`);

  try {
    // Update last login time
    await directus.request(updateItem('unified_users', user_id, {
      last_login: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    console.log(`✅ Session tracked for user: ${user_id}`);
  } catch (error) {
    console.error('❌ Session tracking failed:', error);
    throw error;
  }
}
