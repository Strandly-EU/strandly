#!/usr/bin/env node

/**
 * Clear All Data Script
 * This script will delete all users from Clerk and all related data from Directus
 * 
 * ⚠️ WARNING: This will permanently delete ALL data. Use only in development!
 * 
 * Usage: node clear-all-data.js
 */

import https from 'https';
import http from 'http';
import readline from 'readline';

// Configuration
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN;

if (!CLERK_SECRET_KEY) {
  console.error('❌ Please set CLERK_SECRET_KEY environment variable');
  process.exit(1);
}

if (!DIRECTUS_TOKEN) {
  console.error('❌ Please set DIRECTUS_TOKEN environment variable');
  process.exit(1);
}

// Utility functions
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    
    const requestOptions = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = client.request(url, requestOptions, (res) => {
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
      const response = await makeRequest(`https://api.clerk.dev/v1/users?limit=100&page=${page}`, {
        headers: {
          'Authorization': `Bearer ${CLERK_SECRET_KEY}`
        }
      });

      if (response.statusCode === 200) {
        const pageUsers = response.data.data || response.data;
        users.push(...pageUsers);
        hasMore = pageUsers.length === 100;
        page++;
        console.log(`   Fetched page ${page - 1}: ${pageUsers.length} users`);
      } else {
        console.error(`❌ Failed to fetch users: ${response.statusCode}`);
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

async function deleteClerkUser(userId) {
  try {
    const response = await makeRequest(`https://api.clerk.dev/v1/users/${userId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${CLERK_SECRET_KEY}`
      }
    });

    if (response.statusCode === 200 || response.statusCode === 204) {
      return true;
    } else {
      console.error(`❌ Failed to delete user ${userId}: ${response.statusCode}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Error deleting user ${userId}:`, error.message);
    return false;
  }
}

// Directus functions
async function clearDirectusData() {
  console.log('🧹 Clearing Directus data...');
  
  try {
    // 1. Delete all stylist profiles
    console.log('1️⃣ Deleting stylist profiles...');
    const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (stylistsResponse.statusCode === 200) {
      const stylists = stylistsResponse.data.data || [];
      console.log(`   Found ${stylists.length} stylist profiles to delete`);
      
      for (const stylist of stylists) {
        await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles/${stylist.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`
          }
        });
      }
      console.log('   ✅ Deleted all stylist profiles');
    }

    // 2. Delete all user profiles
    console.log('2️⃣ Deleting user profiles...');
    const usersResponse = await makeRequest(`${DIRECTUS_URL}/items/user_profiles`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (usersResponse.statusCode === 200) {
      const users = usersResponse.data.data || [];
      console.log(`   Found ${users.length} user profiles to delete`);
      
      for (const user of users) {
        await makeRequest(`${DIRECTUS_URL}/items/user_profiles/${user.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`
          }
        });
      }
      console.log('   ✅ Deleted all user profiles');
    }

    // 3. Delete all services (except badges)
    console.log('3️⃣ Deleting services...');
    const servicesResponse = await makeRequest(`${DIRECTUS_URL}/items/services`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (servicesResponse.statusCode === 200) {
      const services = servicesResponse.data.data || [];
      const nonBadgeServices = services.filter(service => !service.name.includes('Badge'));
      console.log(`   Found ${nonBadgeServices.length} non-badge services to delete`);
      
      for (const service of nonBadgeServices) {
        await makeRequest(`${DIRECTUS_URL}/items/services/${service.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`
          }
        });
      }
      console.log('   ✅ Deleted all non-badge services');
    }

    // 4. Delete all junction records
    console.log('4️⃣ Deleting junction records...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (junctionResponse.statusCode === 200) {
      const junctions = junctionResponse.data.data || [];
      console.log(`   Found ${junctions.length} junction records to delete`);
      
      for (const junction of junctions) {
        await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services/${junction.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`
          }
        });
      }
      console.log('   ✅ Deleted all junction records');
    }

    // 5. Delete all reviews
    console.log('5️⃣ Deleting reviews...');
    const reviewsResponse = await makeRequest(`${DIRECTUS_URL}/items/reviews`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (reviewsResponse.statusCode === 200) {
      const reviews = reviewsResponse.data.data || [];
      console.log(`   Found ${reviews.length} reviews to delete`);
      
      for (const review of reviews) {
        await makeRequest(`${DIRECTUS_URL}/items/reviews/${review.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`
          }
        });
      }
      console.log('   ✅ Deleted all reviews');
    }

    console.log('✅ Directus data cleared successfully');

  } catch (error) {
    console.error('❌ Error clearing Directus data:', error.message);
    throw error;
  }
}

// Main execution
async function main() {
  console.log('🚨 CLEAR ALL DATA SCRIPT 🚨');
  console.log('This will permanently delete ALL users and data from both Clerk and Directus');
  console.log('');

  // Confirmation prompts
  const confirm1 = await askQuestion('Are you sure you want to delete ALL data? (type "YES" to confirm): ');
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
  console.log('🔥 Starting data deletion...');
  console.log('');

  try {
    // Step 1: Clear Directus data first
    await clearDirectusData();
    console.log('');

    // Step 2: Delete all Clerk users
    console.log('👥 Deleting all Clerk users...');
    const users = await getAllClerkUsers();
    
    if (users.length > 0) {
      console.log(`Deleting ${users.length} users...`);
      
      let deletedCount = 0;
      for (const user of users) {
        console.log(`   Deleting user: ${user.id} (${user.emailAddresses?.[0]?.emailAddress || 'No email'})`);
        const success = await deleteClerkUser(user.id);
        if (success) {
          deletedCount++;
        }
      }
      
      console.log(`✅ Deleted ${deletedCount}/${users.length} Clerk users`);
    } else {
      console.log('✅ No Clerk users found to delete');
    }

    console.log('');
    console.log('🎉 ALL DATA CLEARED SUCCESSFULLY!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Your app is now completely clean');
    console.log('2. You can start fresh with new user registrations');
    console.log('3. All stylist profiles, services, and user data have been removed');
    console.log('4. Only system badge services remain in Directus');

  } catch (error) {
    console.error('❌ Error during data deletion:', error.message);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
