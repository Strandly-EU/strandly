/**
 * Google Calendar Integration Test
 * Tests the booking functionality with Google Calendar integration
 */

import { chromium } from 'playwright';

async function testGoogleCalendarIntegration() {
  console.log('🧪 Starting Google Calendar Integration Test...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000 // Slow down for better visibility
  });
  
  const context = await browser.newContext({
    // Enable permissions for calendar access
    permissions: ['geolocation', 'notifications']
  });
  
  const page = await context.newPage();
  
  try {
    // Navigate to the app
    console.log('📱 Navigating to Strandly app...');
    await page.goto('http://localhost:8081');
    await page.waitForLoadState('networkidle');
    
    // Check if we're on the home page
    const title = await page.title();
    console.log(`✅ Page loaded: ${title}`);
    
    // Look for a stylist to book with
    console.log('\n🔍 Looking for stylists to book with...');
    
    // Try to find a stylist card or booking button
    const stylistCards = await page.locator('[data-testid="stylist-card"], .stylist-card, [class*="stylist"]').count();
    console.log(`Found ${stylistCards} potential stylist elements`);
    
    // Look for any booking buttons
    const bookingButtons = await page.locator('button:has-text("Book"), button:has-text("Book Now"), [data-testid="book-button"]').count();
    console.log(`Found ${bookingButtons} booking buttons`);
    
    // If no stylists found on home page, try to navigate to stylists page
    if (stylistCards === 0 && bookingButtons === 0) {
      console.log('📋 No stylists found on home page, checking for navigation...');
      
      // Look for navigation links
      const navLinks = await page.locator('a:has-text("Stylists"), a:has-text("Find Stylists"), nav a').count();
      console.log(`Found ${navLinks} navigation links`);
      
      if (navLinks > 0) {
        console.log('🔗 Clicking on stylists navigation...');
        await page.locator('a:has-text("Stylists"), a:has-text("Find Stylists")').first().click();
        await page.waitForLoadState('networkidle');
      }
    }
    
    // Look for booking functionality again
    const bookNowButtons = await page.locator('button:has-text("Book Now"), button:has-text("Book")').count();
    console.log(`\n📅 Found ${bookNowButtons} "Book Now" buttons`);
    
    if (bookNowButtons > 0) {
      console.log('🎯 Testing booking flow...');
      
      // Click on the first booking button
      await page.locator('button:has-text("Book Now"), button:has-text("Book")').first().click();
      await page.waitForTimeout(2000);
      
      // Check if booking modal opened
      const modalVisible = await page.locator('[role="dialog"], .modal, [class*="modal"]').isVisible();
      console.log(`📋 Booking modal visible: ${modalVisible}`);
      
      if (modalVisible) {
        console.log('✅ Booking modal opened successfully!');
        
        // Test date selection
        console.log('\n📅 Testing date selection...');
        const dateInputs = await page.locator('input[type="date"], [data-testid="date-input"]').count();
        console.log(`Found ${dateInputs} date inputs`);
        
        if (dateInputs > 0) {
          // Select a future date
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          const dateString = tomorrow.toISOString().split('T')[0];
          
          await page.locator('input[type="date"], [data-testid="date-input"]').first().fill(dateString);
          console.log(`📅 Selected date: ${dateString}`);
        }
        
        // Test time selection
        console.log('\n⏰ Testing time selection...');
        const timeSlots = await page.locator('[data-testid="time-slot"], .time-slot, button:has-text(":")').count();
        console.log(`Found ${timeSlots} time slots`);
        
        if (timeSlots > 0) {
          await page.locator('[data-testid="time-slot"], .time-slot, button:has-text(":")').first().click();
          console.log('⏰ Selected time slot');
        }
        
        // Test service selection
        console.log('\n💇 Testing service selection...');
        const serviceOptions = await page.locator('[data-testid="service-option"], .service-option, input[type="checkbox"]').count();
        console.log(`Found ${serviceOptions} service options`);
        
        if (serviceOptions > 0) {
          await page.locator('[data-testid="service-option"], .service-option, input[type="checkbox"]').first().click();
          console.log('💇 Selected service');
        }
        
        // Look for Google Calendar integration
        console.log('\n📅 Testing Google Calendar integration...');
        
        // Check for calendar-related elements
        const calendarElements = await page.locator('[data-testid*="calendar"], [class*="calendar"], button:has-text("Calendar")').count();
        console.log(`Found ${calendarElements} calendar-related elements`);
        
        // Check for Google Calendar API loading
        const googleAPILoaded = await page.evaluate(() => {
          return typeof window.gapi !== 'undefined';
        });
        console.log(`🔑 Google API loaded: ${googleAPILoaded}`);
        
        // Check for Google Calendar service
        const calendarServiceLoaded = await page.evaluate(() => {
          return typeof window.googleCalendarService !== 'undefined';
        });
        console.log(`📅 Google Calendar service loaded: ${calendarServiceLoaded}`);
        
        // Test booking confirmation
        console.log('\n✅ Testing booking confirmation...');
        const confirmButtons = await page.locator('button:has-text("Confirm"), button:has-text("Book"), button:has-text("Submit")').count();
        console.log(`Found ${confirmButtons} confirmation buttons`);
        
        if (confirmButtons > 0) {
          console.log('🎯 Attempting to confirm booking...');
          
          // Monitor for Google Calendar API calls
          page.on('request', request => {
            if (request.url().includes('googleapis.com') || request.url().includes('calendar')) {
              console.log(`📅 Google Calendar API request: ${request.method()} ${request.url()}`);
            }
          });
          
          page.on('response', response => {
            if (response.url().includes('googleapis.com') || response.url().includes('calendar')) {
              console.log(`📅 Google Calendar API response: ${response.status()} ${response.url()}`);
            }
          });
          
          // Click confirm button
          await page.locator('button:has-text("Confirm"), button:has-text("Book"), button:has-text("Submit")').first().click();
          await page.waitForTimeout(3000);
          
          // Check for success messages
          const successMessages = await page.locator('text=/success|confirmed|calendar|event/i').count();
          console.log(`Found ${successMessages} success-related messages`);
          
          if (successMessages > 0) {
            const messages = await page.locator('text=/success|confirmed|calendar|event/i').allTextContents();
            console.log('📝 Success messages:', messages);
          }
        }
        
      } else {
        console.log('❌ Booking modal did not open');
      }
    } else {
      console.log('❌ No booking buttons found');
    }
    
    // Test Google Calendar API directly
    console.log('\n🔧 Testing Google Calendar API directly...');
    
    const calendarAPITest = await page.evaluate(async () => {
      try {
        // Check if Google API is available
        if (typeof window.gapi === 'undefined') {
          return { error: 'Google API not loaded' };
        }
        
        // Check if calendar service is available
        if (typeof window.googleCalendarService === 'undefined') {
          return { error: 'Google Calendar service not available' };
        }
        
        // Test initialization
        const initialized = await window.googleCalendarService.initialize();
        return { 
          initialized,
          isSignedIn: window.googleCalendarService.isSignedIn(),
          apiKey: window.googleCalendarService.apiKey ? 'Set' : 'Not set',
          clientId: window.googleCalendarService.clientId ? 'Set' : 'Not set'
        };
      } catch (error) {
        return { error: error.message };
      }
    });
    
    console.log('🔧 Google Calendar API Test Results:', calendarAPITest);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    console.log('\n🏁 Test completed');
    await browser.close();
  }
}

// Run the test
testGoogleCalendarIntegration().catch(console.error);
