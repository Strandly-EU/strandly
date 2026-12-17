import { Request, Response } from 'express';
import * as functions from 'firebase-functions';
import { Webhook } from 'svix';
import { Directus } from '@directus/sdk';

// Environment variables (set in Firebase Console)
const CLERK_WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET || '';
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN || '';

// Initialize Directus
const directus = new Directus(DIRECTUS_URL, {
  auth: {
    staticToken: DIRECTUS_TOKEN,
  },
});

export function createWebhookHandler() {
  return async (req: Request, res: Response) => {
    // Only allow POST requests
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const payload = req.body;
      const headers = req.headers;

      // Verify webhook signature
      const wh = new Webhook(CLERK_WEBHOOK_SECRET);
      const evt = wh.verify(payload.toString(), {
        'svix-id': headers['svix-id'] as string,
        'svix-timestamp': headers['svix-timestamp'] as string,
        'svix-signature': headers['svix-signature'] as string,
      });

      const eventType = evt.type;
      const data = evt.data;

      functions.logger.info(`Webhook received: ${eventType}`, { data });

      // Handle different event types
      switch (eventType) {
        case 'user.created':
          await handleUserCreated(data);
          break;
        case 'user.updated':
          await handleUserUpdated(data);
          break;
        case 'user.deleted':
          await handleUserDeleted(data);
          break;
        default:
          functions.logger.info(`Unhandled event type: ${eventType}`);
      }

      res.status(200).json({ success: true });
    } catch (err: any) {
      functions.logger.error('Webhook error:', err);
      res.status(400).json({ error: err.message });
    }
  };
}

async function handleUserCreated(data: any) {
  try {
    const clerkId = data.id;
    const email = data.email_addresses?.[0]?.email_address;
    const firstName = data.first_name;
    const lastName = data.last_name;

    functions.logger.info('Creating user in Directus', { clerkId, email });

    // Create user in Directus
    const result = await directus.request(
      // @ts-ignore
      directus.rest.createItems('users', {
        clerk_user_id: clerkId,
        email,
        first_name: firstName,
        last_name: lastName,
        status: 'active',
      })
    );

    functions.logger.info('User created successfully', { result });
  } catch (error: any) {
    functions.logger.error('Error creating user:', error);
    throw error;
  }
}

async function handleUserUpdated(data: any) {
  try {
    const clerkId = data.id;
    const email = data.email_addresses?.[0]?.email_address;
    const firstName = data.first_name;
    const lastName = data.last_name;

    functions.logger.info('Updating user in Directus', { clerkId });

    // Find user by clerk_user_id
    const users = await directus.request(
      // @ts-ignore
      directus.rest.readItems('users', {
        filter: { clerk_user_id: { _eq: clerkId } },
        limit: 1,
      })
    );

    if (users.length > 0) {
      const userId = users[0].id;
      await directus.request(
        // @ts-ignore
        directus.rest.updateItem('users', userId, {
          email,
          first_name: firstName,
          last_name: lastName,
        })
      );
      functions.logger.info('User updated successfully');
    } else {
      functions.logger.warn('User not found for update', { clerkId });
    }
  } catch (error: any) {
    functions.logger.error('Error updating user:', error);
    throw error;
  }
}

async function handleUserDeleted(data: any) {
  try {
    const clerkId = data.id;

    functions.logger.info('Deleting user from Directus', { clerkId });

    // Find user by clerk_user_id
    const users = await directus.request(
      // @ts-ignore
      directus.rest.readItems('users', {
        filter: { clerk_user_id: { _eq: clerkId } },
        limit: 1,
      })
    );

    if (users.length > 0) {
      const userId = users[0].id;
      await directus.request(
        // @ts-ignore
        directus.rest.deleteItem('users', userId)
      );
      functions.logger.info('User deleted successfully');
    } else {
      functions.logger.warn('User not found for deletion', { clerkId });
    }
  } catch (error: any) {
    functions.logger.error('Error deleting user:', error);
    throw error;
  }
}
