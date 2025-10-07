#!/usr/bin/env node

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createDirectus, rest, readItems, staticToken, authentication } from '@directus/sdk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function getDirectusClient() {
  const client = createDirectus(DIRECTUS_URL).with(authentication('json')).with(rest());

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in your .env.local file');
  }

  await client.login({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  return client;
}

async function confirmStylist(email) {
  console.log(`🔍 Searching for stylist with email: ${email}...`);

  let directus;
  try {
    directus = await getDirectusClient();
    console.log('✅ Successfully authenticated with Directus');
  } catch (error) {
    console.error('❌ Authentication failed:', error);
    process.exit(1);
  }

  try {
    const users = await directus.request(readItems('unified_users', {
      filter: { email: { _eq: email } }
    }));

    if (users.length > 0) {
      console.log(`✅ Found stylist with email: ${email}`);
    } else {
      console.log(`❌ Stylist with email: ${email} not found.`);
    }
  } catch (error) {
    console.error('❌ Error searching for stylist:', error);
    process.exit(1);
  }
}

const stylistEmail = 'test-stylist-13579@example.com';
confirmStylist(stylistEmail);
