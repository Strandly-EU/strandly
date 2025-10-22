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
  const { id: clerkId, email_addresses, first_name, last_name, unsafe_metadata, public_metadata } = userData;
  if (!email_addresses || email_addresses.length === 0) {
    throw new Error(`User created event for user ${clerkId} has no email addresses.`);
  }
  const email = email_addresses[0].email_address;
  
  // Enhanced debugging for user type detection
  console.log(`🔍 DEBUG: User created event data:`, {
    clerkId,
    email,
    first_name,
    last_name,
    unsafe_metadata,
    public_metadata,
    fullUserData: userData
  });
  
  // User type should be determined by the user's choice during signup
  // This should be passed in the metadata from the frontend
  let userType = unsafe_metadata?.userType || public_metadata?.userType;
  
  // If no user type is provided, this indicates a problem with the signup flow
  if (!userType) {
    console.error(`❌ No user type provided for user ${email}. This indicates a problem with the signup flow.`);
    console.error(`❌ User should have selected 'stylist' or 'client' during signup.`);
    console.error(`❌ Falling back to 'client' as default, but this should be investigated.`);
    userType = 'client'; // Default fallback, but this should not happen in normal flow
  }

  console.log(`🔄 Handling user.created event for: ${email}, type: ${userType}`);

  try {
    // Create user profile directly using Directus SDK
    console.log('📝 Creating user profile using Directus SDK...');
    
    const userProfileData = {
      clerk_user_id: clerkId,
      email: email,
      first_name: first_name,
      last_name: last_name,
      user_type: userType,
      status: 'published', // Use 'published' to match schema requirements
      phone_number: userData.phone_numbers?.[0]?.phone_number || '',
      bio: '',
      preferred_language: 'en',
      timezone: 'Europe/Berlin'
    };

    console.log('Attempting to create user_profile with:', userProfileData);
    const user = await directus.request(createItem('user_profiles', userProfileData));

    // CRITICAL CHECK: Ensure user_profile was successfully created
    if (!user || !user.id) {
      const errorMessage = `❌ Failed to create user_profile for ${email}. User profile is null or missing ID.`;
      console.error(errorMessage, { user });
      throw new Error(errorMessage);
    }
    console.log(`✅ User profile created successfully with ID: ${user.id}`);

    // Create the specific profile (stylist or client)
    if (userType === 'stylist') {
      await createStylistProfile(user.id, clerkId, userData);
    } else {
      await createClientProfile(user.id, clerkId, userData);
    }

    // Update status to active
    await directus.request(updateItem('user_profiles', user.id, {
      status: 'active'
    }));

    console.log(`✅ Successfully created and activated ${userType} user: ${email}`);

  } catch (error) {
    console.error(`❌ User creation process failed for ${email}:`, error);
    throw error;
  }
}

async function createStylistProfile(numericUserId, clerkId, userData) {
  const { first_name, last_name, unsafe_metadata } = userData;
  
  // Set up default availability (8-5 weekdays)
  const defaultAvailability = {
    monday: { start: "08:00", end: "17:00", closed: false },
    tuesday: { start: "08:00", end: "17:00", closed: false },
    wednesday: { start: "08:00", end: "17:00", closed: false },
    thursday: { start: "08:00", end: "17:00", closed: false },
    friday: { start: "08:00", end: "17:00", closed: false },
    saturday: { start: "10:00", end: "16:00", closed: true },
    sunday: { start: "10:00", end: "16:00", closed: true }
  };
  
  try {
    const stylistProfileData = {
      clerk_user_id: clerkId,
      business_name: unsafe_metadata?.business_name || `${first_name} ${last_name}`,
      first_name: first_name,
      last_name: last_name,
      phone_number: userData.phone_numbers?.[0]?.phone_number || '',
      location_address: '',
      location_latitude: null,
      location_longitude: null,
      years_experience: unsafe_metadata?.years_experience || 0,
      headline: unsafe_metadata?.headline || '',
      bio: '',
      specialities: [],
      badges: [],
      social_instagram: '',
      social_website: '',
      social_links: {},
      ratings: 0,
      total_reviews: 0,
      total_bookings: 0,
      total_revenue: 0,
      is_featured: false,
      is_verified: false,
      is_online: true,
      status: 'published',
      price_range: '€€',
      response_time: '24h',
      languages: ['English'],
      availability: defaultAvailability,
      certifications: [],
      last_active: new Date().toISOString(),
      account_type: 'individual',
      business_license: ''
    };

    console.log('Creating stylist profile with data:', stylistProfileData);
    await directus.request(createItem('stylist_profiles', stylistProfileData));
    
    // Set up default business hours (8-5 weekdays)
    // Availability is already set in the profile creation above
    console.log(`✅ Default availability (8-5 weekdays) already set in profile creation for user: ${clerkId}`);
    
    console.log(`✅ Stylist profile created for user: ${clerkId}`);
  } catch (error) {
    console.error('❌ Stylist profile creation failed:', error);
    throw error;
  }
}

async function createClientProfile(numericUserId, clerkId, userData) {
  const { first_name, last_name } = userData;
  
  try {
    const clientProfileData = {
      clerk_user_id: clerkId,
      first_name: first_name,
      last_name: last_name,
      phone_number: userData.phone_numbers?.[0]?.phone_number || '',
      hair_type: '',
      hair_concerns: '',
      favorite_styles: '',
      preferences: {
        first_name: first_name,
        last_name: last_name,
        phone_number: userData.phone_numbers?.[0]?.phone_number || '',
        hair_type: '',
        hair_concerns: '',
        favorite_styles: '',
        preferred_services: [],
        budget_range: 'medium',
        location_preference: 'nearby'
      }
    };

    console.log('Creating client profile with data:', clientProfileData);
    await directus.request(createItem('client_profiles', clientProfileData));
    
    console.log(`✅ Client profile created for user: ${clerkId}`);
  } catch (error) {
    console.error('❌ Client profile creation failed:', error);
    throw error;
  }
}

async function setupDefaultBusinessHours(numericUserId, clerkId) {
  try {
    // Set up default availability (8-5 weekdays) in the stylist_profiles.availability field
    const defaultAvailability = {
      monday: { start: "08:00", end: "17:00", closed: false },
      tuesday: { start: "08:00", end: "17:00", closed: false },
      wednesday: { start: "08:00", end: "17:00", closed: false },
      thursday: { start: "08:00", end: "17:00", closed: false },
      friday: { start: "08:00", end: "17:00", closed: false },
      saturday: { start: "10:00", end: "16:00", closed: true },
      sunday: { start: "10:00", end: "16:00", closed: true }
    };
    
    // Find the stylist profile by clerk_user_id
    const stylistProfiles = await directus.request(readItems('stylist_profiles', {
      filter: { clerk_user_id: { _contains: clerkId } }
    }));
    
    if (stylistProfiles && stylistProfiles.length > 0) {
      const stylistProfile = stylistProfiles[0];
      
      // Update the stylist profile with default availability
      await directus.request(updateItem('stylist_profiles', stylistProfile.id, {
        availability: defaultAvailability
      }));
      
      console.log(`✅ Default availability (8-5 weekdays) set up for stylist: ${clerkId} (Profile ID: ${stylistProfile.id})`);
    } else {
      console.warn(`⚠️ No stylist profile found for clerk ID: ${clerkId}`);
    }
  } catch (error) {
    console.error('❌ Default availability setup failed:', error);
    throw error;
  }
}

async function handleUserUpdated(userData) {
  const { id: clerkId, email_addresses, first_name, last_name, unsafe_metadata } = userData;
  
  console.log(`🔄 Updating user: ${clerkId}`);

  try {
    // Find the user by clerk_user_id to get the numeric Directus ID
    const users = await directus.request(readItems('user_profiles', {
      filter: { clerk_user_id: { _eq: clerkId } }
    }));

    if (!users || users.length === 0) {
      console.warn(`🤷 User with Clerk ID ${clerkId} not found in Directus for update.`);
      return; // Or handle as an error
    }
    const directusId = users[0].id;

    const updatePayload = {
      first_name: first_name,
      last_name: last_name,
      last_login: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      email: email_addresses && email_addresses.length > 0 ? email_addresses[0].email_address : undefined
    };

    await directus.request(updateItem('user_profiles', directusId, updatePayload));

    const userType = unsafe_metadata?.userType;
    if (userType === 'stylist') {
      await updateStylistProfile(clerkId, userData);
    } else if (userType === 'client') {
      await updateClientProfile(clerkId, userData);
    }

    console.log(`✅ Successfully updated user: ${clerkId}`);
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
  if (!id) {
    console.error('❌ User deletion failed: No user ID provided.');
    return;
  }

  console.log(`🔄 Soft deleting user and associated profiles: ${id}`);

  try {
    // Find the user to determine their type
    const users = await directus.request(readItems('user_profiles', {
      filter: { id: { _eq: id } }
    }));

    if (!users || users.length === 0) {
      console.warn(`🤷 User with ID ${id} not found in Directus for deletion.`);
      return; // Nothing to do
    }

    const userToDelete = users[0];
    const userType = userToDelete.user_type;

    // 1. Soft-delete the main user profile
    await directus.request(updateItem('user_profiles', id, {
      status: 'inactive',
      updated_at: new Date().toISOString()
    }));
    console.log(`✅ Successfully soft-deleted user: ${id}`);

    // 2. Soft-delete the associated stylist or client profile
    const profileCollection = userType === 'stylist' ? 'stylist_profiles' : 'client_profiles';
    
    const profiles = await directus.request(readItems(profileCollection, {
      filter: { clerk_user_id: { _eq: id } }
    }));

    if (profiles && profiles.length > 0) {
      const profileId = profiles[0].id;
      await directus.request(updateItem(profileCollection, profileId, {
        status: 'inactive'
      }));
      console.log(`✅ Successfully soft-deleted ${userType} profile for user: ${id}`);
    } else {
      console.warn(`🤷 No ${userType} profile found for user ${id} to deactivate.`);
    }
  } catch (error) {
    console.error('❌ User deletion process failed:', error);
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
