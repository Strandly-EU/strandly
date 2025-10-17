#!/usr/bin/env node

/**
 * Link Images to User Script
 * 
 * This script links existing images to the current user's profile.
 */

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function linkImagesToUser() {
  try {
    console.log('🔄 Linking images to current user...');
    
    const currentUserId = 'user_349lAwCpDhW3weYRbblOSCgxT93';
    const currentStylistId = 479;
    
    console.log('👤 Current user:', currentUserId);
    console.log('👤 Current stylist ID:', currentStylistId);
    
    // Get all junction table entries that are not linked to any stylist
    console.log('📋 Getting unlinked images...');
    const unlinkedResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_files?filter[stylist_profiles_id][_null]=true&limit=10`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!unlinkedResponse.ok) {
      console.log('❌ Failed to fetch unlinked images:', unlinkedResponse.status);
      return;
    }
    
    const unlinkedData = await unlinkedResponse.json();
    console.log('✅ Unlinked images found:', unlinkedData.data.length);
    
    if (unlinkedData.data.length === 0) {
      console.log('⚠️ No unlinked images found');
      return;
    }
    
    // Link the first few images to the current user
    const imagesToLink = unlinkedData.data.slice(0, 5); // Link first 5 images
    console.log('🔗 Linking', imagesToLink.length, 'images to current user...');
    
    for (const image of imagesToLink) {
      try {
        console.log(`🔗 Linking image ${image.directus_files_id}...`);
        
        const updateResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_files/${image.id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            stylist_profiles_id: currentStylistId
          })
        });
        
        if (updateResponse.ok) {
          console.log(`✅ Successfully linked image ${image.directus_files_id}`);
        } else {
          console.log(`❌ Failed to link image ${image.directus_files_id}:`, updateResponse.status);
        }
      } catch (error) {
        console.log(`❌ Error linking image ${image.directus_files_id}:`, error.message);
      }
    }
    
    // Verify the linking
    console.log('🔍 Verifying image linking...');
    const verifyResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_files?filter[stylist_profiles_id][_eq]=${currentStylistId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (verifyResponse.ok) {
      const verifyData = await verifyResponse.json();
      console.log('✅ Verification: Found', verifyData.data.length, 'images linked to current user');
    }
    
  } catch (error) {
    console.error('❌ Error linking images to user:', error.message);
  }
}

// Run the linking
linkImagesToUser();


