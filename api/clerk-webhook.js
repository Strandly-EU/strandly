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

      await directus.request(createItem('users', {
        id: id,
        email: email,
        first_name: attributes.first_name,
        last_name: attributes.last_name,
        role: userType === 'stylist' ? 'stylist-role-id' : 'client-role-id', // Replace with actual role IDs
      }));

      if (userType === 'client') {
        await directus.request(createItem('clients', { user: id }));
      } else if (userType === 'stylist') {
        await directus.request(createItem('stylists', { profile: id }));
      }

      return res.status(200).json({ message: 'User created successfully' });
    } catch (error) {
      console.error('Error creating user in Directus:', error);
      return res.status(500).json({ error: 'Error creating user' });
    }
  }

  return res.status(200).json({ message: 'Webhook received' });
}