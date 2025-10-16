#!/usr/bin/env node

/**
 * Clear Clerk Users Script
 * This script will delete all users from Clerk
 * 
 * ⚠️ WARNING: This will permanently delete ALL Clerk users!
 * 
 * Usage: node clear-clerk-users.js
 */

import https from 'https';
import readline from 'readline';

// Configuration
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

if (!CLERK_SECRET_KEY) {
  console.error('❌ Please set CLERK_SECRET_KEY environment variable');
  console.error('   Example: export CLERK_SECRET_KEY="sk_test_your_secret_key_here"');
  process.exit(1);
}

// Utility functions
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CLERK_SECRET_KEY}`,
        ...options.headers
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve({ statusCode: res.statusCode, data: response });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data: data });
        }
      });
    });

    req.on('error', (e) => reject(e));

    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

function askQuestion(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// Clerk functions
async function getAllClerkUsers() {
  console.log('🔍 Fetching all Clerk users...');
  const users = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    try {
      const response = await makeRequest(`https://api.clerk.dev/v1/users?limit=100&page=${page}`);

      if (response.statusCode === 200) {
        const pageUsers = response.data.data || response.data;
        users.push(...pageUsers);
        hasMore = pageUsers.length === 100;
        page++;
        console.log(`   Fetched page ${page - 1}: ${pageUsers.length} users`);
      } else {
        console.error(`❌ Failed to fetch users: ${response.statusCode}`);
        console.error('Response:', response.data);
        break;
      }
    } catch (error) {
      console.error('❌ Error fetching Clerk users:', error.message);
      break;
    }
  }

  console.log(`✅ Total Clerk users found: ${users.length}`);
  return users;
}

async function deleteClerkUser(userId, userEmail) {
  try {
    const response = await makeRequest(`https://api.clerk.dev/v1/users/${userId}`, {
      method: 'DELETE'
    });

    if (response.statusCode === 200 || response.statusCode === 204) {
      console.log(`   ✅ Deleted: ${userEmail || userId}`);
      return true;
    } else {
      console.error(`   ❌ Failed to delete ${userEmail || userId}: ${response.statusCode}`);
      console.error('   Response:', response.data);
      return false;
    }
  } catch (error) {
    console.error(`   ❌ Error deleting ${userEmail || userId}:`, error.message);
    return false;
  }
}

// Main execution
async function main() {
  console.log('🚨 CLEAR CLERK USERS SCRIPT 🚨');
  console.log('This will permanently delete ALL users from Clerk');
  console.log('');

  // Confirmation prompts
  const confirm1 = await askQuestion('Are you sure you want to delete ALL Clerk users? (type "YES" to confirm): ');
  if (confirm1 !== 'YES') {
    console.log('❌ Operation cancelled');
    process.exit(0);
  }

  const confirm2 = await askQuestion('This action is IRREVERSIBLE. Type "DELETE ALL" to proceed: ');
  if (confirm2 !== 'DELETE ALL') {
    console.log('❌ Operation cancelled');
    process.exit(0);
  }

  console.log('');
  console.log('🔥 Starting Clerk user deletion...');
  console.log('');

  try {
    // Get all users
    const users = await getAllClerkUsers();
    
    if (users.length === 0) {
      console.log('✅ No Clerk users found to delete');
      return;
    }

    // Show users that will be deleted
    console.log('');
    console.log('👥 Users that will be deleted:');
    users.forEach((user, index) => {
      const email = user.emailAddresses?.[0]?.emailAddress || 'No email';
      const firstName = user.firstName || '';
      const lastName = user.lastName || '';
      const name = `${firstName} ${lastName}`.trim() || 'No name';
      console.log(`   ${index + 1}. ${name} (${email}) - ID: ${user.id}`);
    });

    console.log('');
    const finalConfirm = await askQuestion(`Delete these ${users.length} users? (type "DELETE" to confirm): `);
    if (finalConfirm !== 'DELETE') {
      console.log('❌ Operation cancelled');
      process.exit(0);
    }

    // Delete users
    console.log('');
    console.log('🗑️ Deleting users...');
    
    let deletedCount = 0;
    let failedCount = 0;
    
    for (const user of users) {
      const email = user.emailAddresses?.[0]?.emailAddress || 'No email';
      const success = await deleteClerkUser(user.id, email);
      if (success) {
        deletedCount++;
      } else {
        failedCount++;
      }
    }
    
    console.log('');
    console.log('🎉 CLERK USER DELETION COMPLETE!');
    console.log(`✅ Successfully deleted: ${deletedCount} users`);
    if (failedCount > 0) {
      console.log(`❌ Failed to delete: ${failedCount} users`);
    }

  } catch (error) {
    console.error('❌ Error during user deletion:', error.message);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
