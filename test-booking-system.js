#!/usr/bin/env node

/**
 * Test Booking System
 * 
 * This script tests the booking system by creating a test booking
 * and verifying the API endpoints work correctly.
 */

const fetch = require('node-fetch');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';
const TEST_STYLIST_ID = 1; // Assuming stylist ID 1 exists
const TEST_USER_TOKEN = process.env.TEST_USER_TOKEN; // You'll need to get this from a real user

async function testBookingSystem() {
  console.log('🧪 Testing Booking System...\n');

  if (!TEST_USER_TOKEN) {
    console.error('❌ TEST_USER_TOKEN environment variable is required');
    console.log('   Get a token by logging in as a user and checking the network tab');
    process.exit(1);
  }

  try {
    // Test 1: Check availability
    console.log('1️⃣ Testing availability check...');
    const availabilityResponse = await fetch(`${API_BASE_URL}/api/bookings/availability`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TEST_USER_TOKEN}`
      },
      body: JSON.stringify({
        stylistId: TEST_STYLIST_ID,
        date: new Date().toISOString().split('T')[0]
      })
    });

    const availabilityData = await availabilityResponse.json();
    
    if (availabilityResponse.ok) {
      console.log('✅ Availability check successful');
      console.log(`   Found ${availabilityData.timeSlots?.length || 0} time slots`);
      console.log(`   Working hours: ${availabilityData.workingHours?.start} - ${availabilityData.workingHours?.end}`);
    } else {
      console.log('❌ Availability check failed:', availabilityData.error);
      return;
    }

    // Test 2: Create a test booking
    console.log('\n2️⃣ Testing booking creation...');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];

    const testBooking = {
      stylistId: TEST_STYLIST_ID,
      appointmentDate: tomorrowDate,
      appointmentTime: '10:00',
      services: [
        {
          id: '1',
          name: 'Test Service',
          price: 50.00,
          duration: 60,
          description: 'Test booking service'
        }
      ],
      totalAmount: 50.00,
      discountAmount: 0,
      promoCode: null,
      notes: 'Test booking created by automated test',
      paymentMethod: 'card'
    };

    const bookingResponse = await fetch(`${API_BASE_URL}/api/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TEST_USER_TOKEN}`
      },
      body: JSON.stringify(testBooking)
    });

    const bookingData = await bookingResponse.json();

    if (bookingResponse.ok) {
      console.log('✅ Booking creation successful');
      console.log(`   Booking ID: ${bookingData.booking.id}`);
      console.log(`   Stylist: ${bookingData.booking.stylist.name}`);
      console.log(`   Date: ${bookingData.booking.appointmentDate}`);
      console.log(`   Time: ${bookingData.booking.appointmentTime}`);
      console.log(`   Total: €${bookingData.booking.totalAmount}`);

      // Test 3: Get user's bookings
      console.log('\n3️⃣ Testing bookings retrieval...');
      const bookingsResponse = await fetch(`${API_BASE_URL}/api/bookings`, {
        headers: {
          'Authorization': `Bearer ${TEST_USER_TOKEN}`
        }
      });

      const bookingsData = await bookingsResponse.json();

      if (bookingsResponse.ok) {
        console.log('✅ Bookings retrieval successful');
        console.log(`   Found ${bookingsData.bookings?.length || 0} bookings`);
        
        if (bookingsData.bookings?.length > 0) {
          const latestBooking = bookingsData.bookings[0];
          console.log(`   Latest booking: ${latestBooking.stylist.name} on ${latestBooking.appointment_date}`);
        }
      } else {
        console.log('❌ Bookings retrieval failed:', bookingsData.error);
      }

      // Test 4: Get specific booking
      console.log('\n4️⃣ Testing specific booking retrieval...');
      const specificBookingResponse = await fetch(`${API_BASE_URL}/api/bookings/${bookingData.booking.id}`, {
        headers: {
          'Authorization': `Bearer ${TEST_USER_TOKEN}`
        }
      });

      const specificBookingData = await specificBookingResponse.json();

      if (specificBookingResponse.ok) {
        console.log('✅ Specific booking retrieval successful');
        console.log(`   Booking details: ${specificBookingData.booking.stylist.name} - ${specificBookingData.booking.appointment_date}`);
      } else {
        console.log('❌ Specific booking retrieval failed:', specificBookingData.error);
      }

      // Test 5: Cancel the test booking
      console.log('\n5️⃣ Testing booking cancellation...');
      const cancelResponse = await fetch(`${API_BASE_URL}/api/bookings/${bookingData.booking.id}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_TOKEN}`
        },
        body: JSON.stringify({
          reason: 'Automated test cleanup'
        })
      });

      const cancelData = await cancelResponse.json();

      if (cancelResponse.ok) {
        console.log('✅ Booking cancellation successful');
        console.log(`   Booking status: ${cancelData.booking.status}`);
      } else {
        console.log('❌ Booking cancellation failed:', cancelData.error);
      }

    } else {
      console.log('❌ Booking creation failed:', bookingData.error);
      console.log('   Details:', bookingData.details);
    }

    console.log('\n🎉 Booking system test completed!');

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    process.exit(1);
  }
}

// Run the test
testBookingSystem();

