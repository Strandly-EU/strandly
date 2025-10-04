import { Webhook } from 'svix';
import { buffer } from 'micro';
import { createDirectus, rest, createItem } from '@directus/sdk';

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

  const { id, ...attributes } = evt.data;
  const eventType = evt.type;

  if (eventType === 'user.created') {
    try {
      const email = attributes.email_addresses[0].email_address;
      const userType = attributes.unsafe_metadata.userType || 'client'; // Default to client
      
      console.log(`Creating user: ${email}, type: ${userType}`);

      // Create Directus user first with correct role IDs
      const directusRoleId = userType === 'stylist' ? '6bc0f8e4-84b4-4225-a78d-d25d333f07de' : '217a03ed-af5c-4115-a724-0949cb3fd95e';
      
      const directusUser = await directus.request(createItem('directus_users', {
        id: id, // Use Clerk user ID as Directus user ID
        email: email,
        first_name: attributes.first_name,
        last_name: attributes.last_name,
        role: directusRoleId,
        status: 'active',
        clerk_user_id: id, // Store Clerk user ID
        user_type: userType // Set the correct user type
      }));

      // Create regular user record that references the Directus user
      const roleId = userType === 'stylist' ? 1 : 2; // 1 = Stylist, 2 = Customer
      const createdUser = await directus.request(createItem('users', {
        user_id: id, // Store Clerk user ID in user_id field
        email: email,
        role: roleId,
        status: 'published'
      }));

      // Create profile for the user
      const profile = await directus.request(createItem('profiles', {
        first_name: attributes.first_name,
        last_name: attributes.last_name,
        user_id: createdUser.id, // Link to the created user's integer ID
        bio: userType === 'stylist' ? `${attributes.first_name} ${attributes.last_name} stylist` : null,
        status: 'published'
      }));

      if (userType === 'client') {
        await directus.request(createItem('clients', { user: createdUser.id }));
      } else if (userType === 'stylist') {
        // Create proper stylist record with required fields
        await directus.request(createItem('stylists', {
          user_id: id, // Use the Clerk user ID (UUID)
          profile: id, // Use the Clerk user ID (UUID) - this links to directus_users.id
          first_name: attributes.first_name,
          last_name: attributes.last_name,
          email: email,
          clerk_user_id: id,
          bio: `${attributes.first_name} ${attributes.last_name} stylist`,
          location_city: null,
          location_country: null,
          is_featured: false,
          ratings: 5,
          badges: [],
          service_group_order: [],
          status: 'active'
        }));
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