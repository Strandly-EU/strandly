#!/usr/bin/env node

/**
 * Clear Directus Data Script
 * This script will delete all user-related data from Directus
 * 
 * ⚠️ WARNING: This will permanently delete ALL user data from Directus!
 * 
 * Usage: node clear-directus-data.js
 */

import https from 'https';
import http from 'http';
import readline from 'readline';

// Configuration
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN;

if (!DIRECTUS_TOKEN) {
  console.error('❌ Please set DIRECTUS_TOKEN environment variable');
  console.error('   Example: export DIRECTUS_TOKEN="your_directus_token_here"');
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
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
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

// Directus functions
async function clearDirectusData() {
  console.log('🧹 Clearing Directus data...');
  
  try {
    // 1. Delete all stylist profiles
    console.log('1️⃣ Deleting stylist profiles...');
    const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles`);

    if (stylistsResponse.statusCode === 200) {
      const stylists = stylistsResponse.data.data || [];
      console.log(`   Found ${stylists.length} stylist profiles to delete`);
      
      for (const stylist of stylists) {
        const response = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles/${stylist.id}`, {
          method: 'DELETE'
        });
        if (response.statusCode === 200 || response.statusCode === 204) {
          console.log(`   ✅ Deleted stylist: ${stylist.business_name || stylist.id}`);
        } else {
          console.log(`   ❌ Failed to delete stylist: ${stylist.business_name || stylist.id}`);
        }
      }
      console.log('   ✅ Completed stylist profile deletion');
    }

    // 2. Delete all user profiles
    console.log('2️⃣ Deleting user profiles...');
    const usersResponse = await makeRequest(`${DIRECTUS_URL}/items/user_profiles`);

    if (usersResponse.statusCode === 200) {
      const users = usersResponse.data.data || [];
      console.log(`   Found ${users.length} user profiles to delete`);
      
      for (const user of users) {
        const response = await makeRequest(`${DIRECTUS_URL}/items/user_profiles/${user.id}`, {
          method: 'DELETE'
        });
        if (response.statusCode === 200 || response.statusCode === 204) {
          console.log(`   ✅ Deleted user: ${user.first_name} ${user.last_name}`);
        } else {
          console.log(`   ❌ Failed to delete user: ${user.first_name} ${user.last_name}`);
        }
      }
      console.log('   ✅ Completed user profile deletion');
    }

    // 3. Delete all services (except badges)
    console.log('3️⃣ Deleting services...');
    const servicesResponse = await makeRequest(`${DIRECTUS_URL}/items/services`);

    if (servicesResponse.statusCode === 200) {
      const services = servicesResponse.data.data || [];
      const nonBadgeServices = services.filter(service => !service.name.includes('Badge'));
      console.log(`   Found ${nonBadgeServices.length} non-badge services to delete`);
      
      for (const service of nonBadgeServices) {
        const response = await makeRequest(`${DIRECTUS_URL}/items/services/${service.id}`, {
          method: 'DELETE'
        });
        if (response.statusCode === 200 || response.statusCode === 204) {
          console.log(`   ✅ Deleted service: ${service.name}`);
        } else {
          console.log(`   ❌ Failed to delete service: ${service.name}`);
        }
      }
      console.log('   ✅ Completed service deletion');
    }

    // 4. Delete all junction records
    console.log('4️⃣ Deleting junction records...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);

    if (junctionResponse.statusCode === 200) {
      const junctions = junctionResponse.data.data || [];
      console.log(`   Found ${junctions.length} junction records to delete`);
      
      for (const junction of junctions) {
        const response = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services/${junction.id}`, {
          method: 'DELETE'
        });
        if (response.statusCode === 200 || response.statusCode === 204) {
          console.log(`   ✅ Deleted junction record: ${junction.id}`);
        } else {
          console.log(`   ❌ Failed to delete junction record: ${junction.id}`);
        }
      }
      console.log('   ✅ Completed junction record deletion');
    }

    // 5. Delete all reviews
    console.log('5️⃣ Deleting reviews...');
    const reviewsResponse = await makeRequest(`${DIRECTUS_URL}/items/reviews`);

    if (reviewsResponse.statusCode === 200) {
      const reviews = reviewsResponse.data.data || [];
      console.log(`   Found ${reviews.length} reviews to delete`);
      
      for (const review of reviews) {
        const response = await makeRequest(`${DIRECTUS_URL}/items/reviews/${review.id}`, {
          method: 'DELETE'
        });
        if (response.statusCode === 200 || response.statusCode === 204) {
          console.log(`   ✅ Deleted review: ${review.id}`);
        } else {
          console.log(`   ❌ Failed to delete review: ${review.id}`);
        }
      }
      console.log('   ✅ Completed review deletion');
    }

    console.log('✅ Directus data cleared successfully');

  } catch (error) {
    console.error('❌ Error clearing Directus data:', error.message);
    throw error;
  }
}

// Main execution
async function main() {
  console.log('🚨 CLEAR DIRECTUS DATA SCRIPT 🚨');
  console.log('This will permanently delete ALL user data from Directus');
  console.log('');

  // Confirmation prompts
  const confirm1 = await askQuestion('Are you sure you want to delete ALL Directus data? (type "YES" to confirm): ');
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
  console.log('🔥 Starting Directus data deletion...');
  console.log('');

  try {
    await clearDirectusData();

    console.log('');
    console.log('🎉 DIRECTUS DATA CLEARED SUCCESSFULLY!');
    console.log('');
    console.log('What was deleted:');
    console.log('✅ All stylist profiles');
    console.log('✅ All user profiles');
    console.log('✅ All services (except system badges)');
    console.log('✅ All junction records');
    console.log('✅ All reviews');
    console.log('');
    console.log('What remains:');
    console.log('✅ System badge services');
    console.log('✅ Database schema and structure');

  } catch (error) {
    console.error('❌ Error during data deletion:', error.message);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);
