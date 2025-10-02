import { Webhook } from 'svix';
import { createDirectus, rest, createItem, readRoles } from '@directus/sdk';

const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL;
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN;

const directus = createDirectus(DIRECTUS_URL).with(rest());

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!WEBHOOK_SECRET) {
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  const wh = new Webhook(WEBHOOK_SECRET);

  let evt;
  try {
    evt = wh.verify(req.body, req.headers);
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return res.status(400).json({ error: 'Invalid webhook signature' });
  }

  const { id, type, data } = evt;

  switch (type) {
    case 'user.created':
      try {
        const { id: clerk_user_id, email_addresses, first_name, last_name, public_metadata } = data;
        const email = email_addresses[0].email_address;
        const userType = public_metadata.userType || 'client';

        // 1. Get the role ID for the user type
        const roleName = userType === 'stylist' ? 'Stylist' : 'Client';
        const roles = await directus.request(readRoles({ filter: { name: { _eq: roleName } } }));
        if (!roles || roles.length === 0) {
          throw new Error(`Role '${roleName}' not found in Directus.`);
        }
        const roleId = roles[0].id;

        // 2. Create the user
        const newUser = await directus.request(
          createItem('directus_users', {
            first_name,
            last_name,
            email,
            password: Math.random().toString(36).slice(-8), // Generate a random password
            role: roleId,
            status: 'active',
            external_identifier: clerk_user_id,
          })
        );

        const userId = newUser.id;

        // 3. Create stylist or client specific profile
        if (userType === 'stylist') {
          const { phone_number, location, experience, specialties, bio, head_line, social_instagram, social_tiktok, social_facebook, social_whatsapp, social_website, booking_url } = public_metadata;
          const [location_city, location_country] = location ? location.split(',').map(s => s.trim()) : [null, null];

          await directus.request(
            createItem('stylists', {
              profile: userId,
              phone_number,
              location_city,
              location_country,
              experience,
              skills: specialties,
              bio,
              head_line,
              social_instagram,
              social_tiktok,
              social_facebook,
              social_whatsapp,
              social_website,
              booking_url,
            })
          );
        } else if (userType === 'client') {
          const { hair_type, hair_concerns, favorite_styles } = public_metadata;
          await directus.request(
            createItem('clients', {
              user: userId,
              hair_type,
              hair_concerns,
              favorite_styles,
            })
          );
        }


      } catch (error) {
        console.error('Error creating user in Directus:', error);
        return res.status(500).json({ error: 'Failed to create user in Directus' });
      }
      break;
    case 'user.updated':
      try {
        const { id: clerk_user_id, first_name, last_name } = data;

        const users = await directus.request(
          readItems('directus_users', {
            filter: { external_identifier: { _eq: clerk_user_id } },
          })
        );

        if (users.length > 0) {
          const userId = users[0].id;
          await directus.request(
            updateItem('directus_users', userId, {
              first_name,
              last_name,
            })
          );
          console.log('User updated in Directus:', data);
        }
      } catch (error) {
        console.error('Error updating user in Directus:', error);
        return res.status(500).json({ error: 'Failed to update user in Directus' });
      }
      break;
    case 'user.deleted':
      try {
        const { id: clerk_user_id } = data;

        const users = await directus.request(
          readItems('directus_users', {
            filter: { external_identifier: { _eq: clerk_user_id } },
          })
        );

        if (users.length > 0) {
          const userId = users[0].id;
          await directus.request(deleteItem('directus_users', userId));
          console.log('User deleted in Directus:', data);
        }
      } catch (error) {
        console.error('Error deleting user in Directus:', error);
        return res.status(500).json({ error: 'Failed to delete user in Directus' });
      }
      break;
    default:
      console.log('Unhandled webhook event:', type);
  }

  res.status(200).json({ received: true });
}
