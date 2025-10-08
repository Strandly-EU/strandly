const { Webhook } = require('svix');
const { buffer } = require('micro');
const { createDirectus, rest, createItem, updateItem, readItems, staticToken } = require('@directus/sdk');

const directus = createDirectus(process.env.VITE_DIRECTUS_URL).with(rest()).with(staticToken(process.env.DIRECTUS_TOKEN));

// This config is for Next.js, not used in this Express server
// export const config = {{
//   api: {{
//     bodyParser: false,
//   }},
// }};

async function handler(req, res) {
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
  const svix_id = headers['svix-id'];
  const svix_timestamp = headers['svix-timestamp'];
  const svix_signature = headers['svix-signature'];

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return res.status(400).json({ error: 'Error occured -- no svix headers' });
  }

  const payload = (await buffer(req)).toString();
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt;
  try {
    evt = wh.verify(payload, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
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

async function handleUserCreated(userData) {
  const { id, email_addresses, first_name, last_name, unsafe_metadata } = userData;
  if (!email_addresses || email_addresses.length === 0) {
    throw new Error(`User created event for user ${id} has no email addresses.`);
  }
  const email = email_addresses[0].email_address;
  const userType = unsafe_metadata?.userType || 'client';
  
  console.log(`🔄 Creating user: ${email}, type: ${userType}`);

  try {
    const unifiedUser = await directus.request(createItem('user_profiles', {
      id: id,
      email: email,
      first_name: first_name,
      last_name: last_name,
      user_type: userType,
      status: 'active',
      created_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
    }));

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

async function createStylistProfile(userId, userData) {
  const { first_name, last_name, unsafe_metadata } = userData;
  
  try {
    await directus.request(createItem('stylist_profiles', {
      clerk_user_id: userId,
      business_name: unsafe_metadata?.business_name || `${first_name} ${last_name} Studio`,
      years_experience: unsafe_metadata?.years_experience || 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));
    
    await setupDefaultBusinessHours(userId);
    
    console.log(`✅ Stylist profile created for user: ${userId}`);
  } catch (error) {
    console.error('❌ Stylist profile creation failed:', error);
    throw error;
  }
}

async function createClientProfile(userId, userData) {
  try {
    await directus.request(createItem('client_profiles', {
      clerk_user_id: userId,
      preferences: {
        preferred_services: [],
        budget_range: 'medium',
        location_preference: 'nearby'
      },
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));
    
    console.log(`✅ Client profile created for user: ${userId}`);
  } catch (error) {
    console.error('❌ Client profile creation failed:', error);
    throw error;
  }
}

async function setupDefaultBusinessHours(userId) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  try {
    for (const day of days) {
      await directus.request(createItem('stylist_business_hours', {
        stylist_id: userId,
        day_of_week: day,
        is_open: day !== 'Sunday',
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

async function handleUserUpdated(userData) {
  const { id, email_addresses, first_name, last_name, unsafe_metadata } = userData;
  
  console.log(`🔄 Updating user: ${id}`);

  try {
    const updatePayload = {
      first_name: first_name,
      last_name: last_name,
      last_login: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    let userIdentifier = id;
    if (email_addresses && email_addresses.length > 0) {
      updatePayload.email = email_addresses[0].email_address;
      userIdentifier = updatePayload.email;
    }

    await directus.request(updateItem('user_profiles', id, updatePayload));

    const userType = unsafe_metadata?.userType;
    if (userType === 'stylist') {
      await updateStylistProfile(id, userData);
    } else if (userType === 'client') {
      await updateClientProfile(id, userData);
    }

    console.log(`✅ Successfully updated user: ${userIdentifier}`);
  } catch (error) {
    console.error('❌ User update failed:', error);
    throw error;
  }
}

async function updateStylistProfile(userId, userData) {
  const { first_name, last_name, unsafe_metadata } = userData;
  
  try {
    const items = await directus.request(readItems('stylist_profiles', {
        filter: {
            clerk_user_id: { _eq: userId }
        }
    }));

    if (items.length > 0) {
        const profileId = items[0].id;
        await directus.request(updateItem('stylist_profiles', profileId, {
          stylist_name: `${first_name} ${last_name}`,
          business_name: unsafe_metadata?.business_name,
          years_experience: unsafe_metadata?.years_experience,
          experience_description: unsafe_metadata?.experience_description,
          updated_at: new Date().toISOString()
        }));
        console.log(`✅ Stylist profile updated for user: ${userId}`);
    } else {
        await createStylistProfile(userId, userData);
    }
  } catch (error) {
    console.error('❌ Stylist profile update failed:', error);
    throw error;
  }
}

async function updateClientProfile(userId, userData) {
  const { unsafe_metadata } = userData;
  
  try {
    const items = await directus.request(readItems('client_profiles', {
        filter: {
            clerk_user_id: { _eq: userId }
        }
    }));

    if (items.length > 0) {
        const profileId = items[0].id;
        await directus.request(updateItem('client_profiles', profileId, {
          preferences: {
            preferred_services: [],
            budget_range: 'medium',
            location_preference: 'nearby'
          },
          status: 'active',
          updated_at: new Date().toISOString()
        }));
        console.log(`✅ Client profile updated for user: ${userId}`);
    } else {
        await createClientProfile(userId, userData);
    }
  } catch (error) {
    console.error('❌ Client profile update failed:', error);
    throw error;
  }
}

async function handleUserDeleted(userData) {
  const { id } = userData;
  
  console.log(`🔄 Soft deleting user: ${id}`);

  try {
    await directus.request(updateItem('user_profiles', id, {
      status: 'inactive',
      updated_at: new Date().toISOString()
    }));

    console.log(`✅ Successfully soft deleted user: ${id}`);
  } catch (error) {
    console.error('❌ User deletion failed:', error);
    throw error;
  }
}

async function handleSessionCreated(sessionData) {
  const { user_id } = sessionData;
  
  console.log(`🔄 Tracking session for user: ${user_id}`);

  try {
    await directus.request(updateItem('user_profiles', user_id, {
      last_login: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    console.log(`✅ Session tracked for user: ${user_id}`);
  } catch (error) {
    console.error('❌ Session tracking failed:', error);
    throw error;
  }
}

module.exports = handler;
