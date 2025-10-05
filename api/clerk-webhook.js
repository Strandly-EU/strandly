import { Webhook } from 'svix';
import { buffer } from 'micro';
import { createDirectus, rest, createItem } from '@directus/sdk';

// Webhook event structure (no TypeScript interface in JS file)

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

  const { id, ...attributes } = evt.data;
  const eventType = evt.type;

  if (eventType === 'user.created') {
    try {
      const email = attributes.email_addresses[0].email_address;
      const userType = attributes.unsafe_metadata.userType || 'client'; // Default to client
      
      console.log(`Creating user: ${email}, type: ${userType}`);

      // Create unified user in the new structure
      const unifiedUser = await directus.request(createItem('unified_users', {
        id: id, // Use Clerk user ID as Directus user ID
        email: email,
        first_name: attributes.first_name,
        last_name: attributes.last_name,
        phone_number: attributes.phone_numbers?.[0]?.phone_number || '',
        user_type: userType,
        status: 'active',
        bio: userType === 'stylist' ? `${attributes.first_name} ${attributes.last_name} stylist` : '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      console.log(`Created unified user: ${unifiedUser.id}`);

      if (userType === 'stylist') {
        // Create stylist profile
        await directus.request(createItem('stylist_profiles', {
          unified_user_id: id, // Link to unified user
          business_name: `${attributes.first_name} ${attributes.last_name}`,
          stylist_name: `${attributes.first_name} ${attributes.last_name}`,
          business_address: '',
          business_phone: attributes.phone_numbers?.[0]?.phone_number || '',
          business_email: email,
          bio: `${attributes.first_name} ${attributes.last_name} stylist`,
          ratings: 5,
          badges: [],
          is_featured: false,
          is_verified: false,
          is_top_rated: false,
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }));
        console.log(`Created stylist profile for: ${email}`);
      } else if (userType === 'client') {
        // Create client profile
        await directus.request(createItem('client_profiles', {
          unified_user_id: id, // Link to unified user
          preferences: {},
          booking_history: [],
          favorite_stylists: [],
          notification_settings: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }));
        console.log(`Created client profile for: ${email}`);
      }

      console.log(`Successfully created ${userType} user: ${email}`);
      return res.status(200).json({ message: 'User created successfully' });
    } catch (error) {
      console.error('Error creating user in Directus:', error);
      return res.status(500).json({ error: 'Error creating user' });
    }
  }

  return res.status(200).json({ message: 'Webhook received' });
}