import { fetch } from 'node-fetch-native';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WEBHOOK_SECRET =
  process.env.CLERK_WEBHOOK_SECRET || process.env.VITE_CLERK_WEBHOOK_SECRET;
const WEBHOOK_URL = 'http://localhost:3002/api/webhooks/clerk';

async function runTest() {
  if (!WEBHOOK_SECRET) {
    console.error('❌ Error: CLERK_WEBHOOK_SECRET is not set in your environment variables.');
    process.exit(1);
  }

  try {
    // ✅ Load raw JSON body (not double-stringified)
    const payloadPath = path.join(__dirname, 'test-payload.json');
    const payloadString = fs.readFileSync(payloadPath, 'utf-8').trim();
    console.log('✅ Payload loaded from test-payload.json');
    console.log('Body preview:', payloadString.slice(0, 200) + '...');

    // ✅ Generate Svix-compatible signature
    const svixId = `msg_${Date.now()}_test`;
    const svixTimestamp = Math.floor(Date.now() / 1000).toString();
    const signedContent = `${svixId}.${svixTimestamp}.${payloadString}`;

    const hmac = crypto.createHmac('sha256', WEBHOOK_SECRET);
    hmac.update(signedContent);
    const signature = `v1,${hmac.digest('base64')}`;

    const headers = {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': signature,
      'content-type': 'application/json',
    };

    console.log('✅ Svix headers generated');
    console.log('🧠 Headers:', headers);

    // ✅ Send raw JSON body (already string)
    console.log(`\n🚀 Sending test webhook to: ${WEBHOOK_URL}\n`);
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers,
      body: payloadString,
    });

    console.log(`📬 Server responded with status: ${response.status}`);
    const responseBody = await response.json().catch(() => ({}));
    console.log('📝 Response body:', JSON.stringify(responseBody, null, 2));

    if (response.ok) {
      console.log('\n🎉 Test successful! Webhook verified.\n');
    } else {
      console.error('\n🔥 Test failed! Check the server logs for more details.\n');
    }
  } catch (error) {
    console.error('\n❌ Error during test:', error);
  }
}

runTest();