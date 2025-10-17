#!/usr/bin/env node

/**
 * Development Webhook Server
 * Runs the Clerk webhook locally for testing
 */

// Set environment variables
process.env.VITE_DIRECTUS_URL = 'https://strandly.onrender.com';
process.env.DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

const express = require('express');
const cors = require('cors');
const { createDirectus, rest, createItem, updateItem, readItems, staticToken } = require('@directus/sdk');

const app = express();
const PORT = 3003;

// Initialize Directus
const directus = createDirectus(process.env.VITE_DIRECTUS_URL)
  .with(rest())
  .with(staticToken(process.env.DIRECTUS_TOKEN));

// Enable CORS
app.use(cors({
  origin: ['http://localhost:8083', 'http://localhost:8087', 'http://localhost:3000'],
  credentials: true
}));

// Parse JSON bodies
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'dev-webhook-server'
  });
});

// Webhook endpoint
app.post('/api/enhanced-clerk-webhook', async (req, res) => {
  try {
    const { data: userData, type } = req.body;
    
    console.log('🔔 Webhook received:', {
      type,
      userId: userData?.id,
      email: userData?.email_addresses?.[0]?.email_address,
      unsafe_metadata: userData?.unsafe_metadata
    });

    if (type !== 'user.created') {
      return res.json({ message: 'Event type not handled', type });
    }

    const { id: clerkId, email_addresses, first_name, last_name, unsafe_metadata, public_metadata } = userData;
    const email = email_addresses?.[0]?.email_address;

    if (!email) {
      return res.status(400).json({ error: 'No email found' });
    }

    // Enhanced user type detection with fallbacks
    let userType = unsafe_metadata?.userType || public_metadata?.userType;
    
    // Fallback: Detect stylist based on email or name patterns
    if (!userType) {
      const emailLower = email.toLowerCase();
      const firstNameLower = (first_name || '').toLowerCase();
      const lastNameLower = (last_name || '').toLowerCase();
      
      if (emailLower.includes('stylist') || 
          firstNameLower.includes('stylist') || 
          lastNameLower.includes('stylist')) {
        userType = 'stylist';
        console.log(`🔍 Fallback detection: User ${email} detected as stylist based on email/name pattern`);
      } else {
        userType = 'client';
      }
    }

    console.log(`🔄 Processing user: ${email}, type: ${userType}`);

    // Check if user already exists
    const existingUsers = await directus.request(readItems('user_profiles', {
      filter: {
        clerk_user_id: {
          _eq: clerkId
        }
      },
      fields: ['id', 'user_type']
    }));

    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0];
      console.log(`⚠️ User already exists with ID ${existingUser.id}, type: ${existingUser.user_type}`);
      
      // Update user type if it's different
      if (existingUser.user_type !== userType) {
        console.log(`🔄 Updating user type from ${existingUser.user_type} to ${userType}`);
        await directus.request(updateItem('user_profiles', existingUser.id, {
          user_type: userType
        }));
      }
      
      return res.json({
        success: true,
        message: `User already exists, type: ${userType}`,
        userType,
        userId: existingUser.id
      });
    }

    // Create user profile
    const userProfileData = {
      clerk_user_id: clerkId,
      email: email,
      first_name: first_name,
      last_name: last_name,
      user_type: userType,
      status: 'published',
      phone_number: userData.phone_numbers?.[0]?.phone_number || '',
      bio: '',
      preferred_language: 'en',
      timezone: 'Europe/Berlin'
    };

    console.log('📝 Creating user profile with data:', userProfileData);
    const user = await directus.request(createItem('user_profiles', userProfileData));

    if (!user || !user.id) {
      throw new Error('Failed to create user profile');
    }
    console.log(`✅ User profile created with ID: ${user.id}`);

    // Create specific profile based on user type
    if (userType === 'stylist') {
      const stylistProfileData = {
        clerk_user_id: clerkId,
        business_name: unsafe_metadata?.business_name || `${first_name} ${last_name}`,
        first_name: first_name,
        last_name: last_name,
        email: email,
        phone_number: userData.phone_numbers?.[0]?.phone_number || '',
        location_address: '',
        location_latitude: null,
        location_longitude: null,
        years_experience: unsafe_metadata?.years_experience || 0,
        headline: '',
        bio: '',
        specialities: [],
        badges: [],
        social_instagram: '',
        social_website: '',
        social_links: {},
        ratings: 5,
        total_reviews: 0,
        total_bookings: 0,
        total_revenue: 0,
        is_featured: false,
        is_verified: false,
        is_online: true,
        status: 'published',
        price_range: '€€',
        response_time: '24h',
        languages: ['English'],
        certifications: [],
        last_active: new Date().toISOString(),
        account_type: 'individual',
        business_license: ''
      };

      console.log('📝 Creating stylist profile with data:', stylistProfileData);
      await directus.request(createItem('stylist_profiles', stylistProfileData));
      console.log(`✅ Stylist profile created for user: ${clerkId}`);
    } else {
      const clientProfileData = {
        clerk_user_id: clerkId,
        first_name: first_name,
        last_name: last_name,
        email: email,
        phone_number: userData.phone_numbers?.[0]?.phone_number || '',
        hair_type: '',
        hair_concerns: '',
        favorite_styles: '',
        user_type: 'client',
        display_name: `${first_name} ${last_name}`,
        phone_number_direct: userData.phone_numbers?.[0]?.phone_number || '',
        total_bookings: 0,
        total_spent: 0,
        preferences: {
          first_name: first_name,
          last_name: last_name,
          email: email,
          phone_number: userData.phone_numbers?.[0]?.phone_number || '',
          hair_type: '',
          hair_concerns: '',
          favorite_styles: '',
          preferred_services: [],
          budget_range: 'medium',
          location_preference: 'nearby'
        }
      };

      console.log('📝 Creating client profile with data:', clientProfileData);
      await directus.request(createItem('client_profiles', clientProfileData));
      console.log(`✅ Client profile created for user: ${clerkId}`);
    }

    // Update user status to active
    await directus.request(updateItem('user_profiles', user.id, {
      status: 'active'
    }));

    console.log(`✅ Successfully created and activated ${userType} user: ${email}`);

    res.json({
      success: true,
      message: `Successfully created ${userType} user`,
      userType,
      userId: user.id
    });

  } catch (error) {
    console.error('❌ Webhook processing error:', error);
    res.status(500).json({ 
      error: 'Failed to process webhook', 
      details: error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Development webhook server running on port ${PORT}`);
  console.log(`🔗 Webhook URL: http://localhost:${PORT}/api/enhanced-clerk-webhook`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log(`🔧 Environment:`, {
    directus_url: process.env.VITE_DIRECTUS_URL,
    has_token: !!process.env.DIRECTUS_TOKEN
  });
});

module.exports = app;
