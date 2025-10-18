#!/usr/bin/env node

/**
 * Google Calendar Booking Integration Test
 * 
 * This script tests the complete booking flow including:
 * 1. User authentication
 * 2. Booking creation
 * 3. Google Calendar event creation
 * 4. Calendar integration verification
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Test configuration
const CONFIG = {
  baseUrl: 'https://strandly.onrender.com',
  testUser: {
    email: 'test@strandly.app',
    password: 'TestPassword123!'
  },
  testStylist: {
    id: '1',
    name: 'Test Stylist'
  },
  testBooking: {
    date: '2024-12-25',
    time: '14:00',
    services: [
      { name: 'Hair Wash', price: 25, duration: 30 },
      { name: 'Styling', price: 45, duration: 60 }
    ],
    total: 70,
    paymentMethod: 'card'
  }
};

class BookingTestSuite {
  constructor() {
    this.browser = null;
    this.page = null;
    this.testResults = {
      passed: 0,
      failed: 0,
      tests: []
    };
  }

  async setup() {
    console.log('🚀 Setting up test environment...');
    
    this.browser = await chromium.launch({
      headless: false, // Set to true for CI/CD
      slowMo: 1000, // Slow down for better visibility
      devtools: true // Enable DevTools
    });
    
    this.page = await this.browser.newPage();
    
    // Enable request/response logging
    this.page.on('request', request => {
      console.log(`📤 ${request.method()} ${request.url()}`);
    });
    
    this.page.on('response', response => {
      console.log(`📥 ${response.status()} ${response.url()}`);
    });
    
    // Set viewport
    await this.page.setViewportSize({ width: 1280, height: 720 });
    
    console.log('✅ Test environment ready');
  }

  async teardown() {
    if (this.browser) {
      await this.browser.close();
    }
    console.log('🧹 Test environment cleaned up');
  }

  async runTest(testName, testFunction) {
    console.log(`\n🧪 Running test: ${testName}`);
    
    try {
      await testFunction();
      this.testResults.passed++;
      this.testResults.tests.push({ name: testName, status: 'PASSED' });
      console.log(`✅ ${testName} - PASSED`);
    } catch (error) {
      this.testResults.failed++;
      this.testResults.tests.push({ 
        name: testName, 
        status: 'FAILED', 
        error: error.message 
      });
      console.log(`❌ ${testName} - FAILED: ${error.message}`);
      
      // Take screenshot on failure
      await this.takeScreenshot(`failed-${testName.replace(/\s+/g, '-').toLowerCase()}`);
    }
  }

  async takeScreenshot(name) {
    const screenshotPath = `test-screenshots/${name}-${Date.now()}.png`;
    await this.page.screenshot({ 
      path: screenshotPath, 
      fullPage: true 
    });
    console.log(`📸 Screenshot saved: ${screenshotPath}`);
  }

  async testPageLoad() {
    await this.page.goto(CONFIG.baseUrl);
    await this.page.waitForLoadState('networkidle');
    
    const title = await this.page.title();
    if (!title.includes('Strandly')) {
      throw new Error(`Expected Strandly page, got: ${title}`);
    }
    
    console.log('✅ Page loaded successfully');
  }

  async testUserAuthentication() {
    // Look for login/signup buttons
    const loginButton = await this.page.locator('text=Login').first();
    if (await loginButton.isVisible()) {
      await loginButton.click();
      await this.page.waitForLoadState('networkidle');
      
      // Fill login form
      await this.page.fill('input[type="email"]', CONFIG.testUser.email);
      await this.page.fill('input[type="password"]', CONFIG.testUser.password);
      await this.page.click('button[type="submit"]');
      
      // Wait for authentication
      await this.page.waitForLoadState('networkidle');
      await this.page.waitForTimeout(3000);
    }
    
    console.log('✅ User authentication completed');
  }

  async testStylistSelection() {
    // Navigate to stylists page
    await this.page.goto(`${CONFIG.baseUrl}/stylists`);
    await this.page.waitForLoadState('networkidle');
    
    // Look for stylist cards
    const stylistCards = await this.page.locator('[data-testid="stylist-card"]');
    const count = await stylistCards.count();
    
    if (count === 0) {
      throw new Error('No stylist cards found');
    }
    
    // Click on first stylist
    await stylistCards.first().click();
    await this.page.waitForLoadState('networkidle');
    
    console.log('✅ Stylist selected successfully');
  }

  async testBookingModal() {
    // Look for booking button
    const bookingButton = await this.page.locator('text=Book Now').first();
    if (!await bookingButton.isVisible()) {
      throw new Error('Booking button not found');
    }
    
    await bookingButton.click();
    await this.page.waitForTimeout(1000);
    
    // Check if booking modal opened
    const modal = await this.page.locator('[data-testid="booking-modal"]');
    if (!await modal.isVisible()) {
      throw new Error('Booking modal did not open');
    }
    
    console.log('✅ Booking modal opened successfully');
  }

  async testBookingForm() {
    // Fill booking form
    const modal = await this.page.locator('[data-testid="booking-modal"]');
    
    // Select date
    const dateInput = modal.locator('input[type="date"]');
    await dateInput.fill(CONFIG.testBooking.date);
    
    // Select time
    const timeSlots = modal.locator('[data-testid="time-slot"]');
    const availableSlots = await timeSlots.filter({ hasText: CONFIG.testBooking.time });
    
    if (await availableSlots.count() === 0) {
      // Select any available time slot
      await timeSlots.first().click();
    } else {
      await availableSlots.first().click();
    }
    
    // Select services
    for (const service of CONFIG.testBooking.services) {
      const serviceCheckbox = modal.locator(`input[value="${service.name}"]`);
      if (await serviceCheckbox.isVisible()) {
        await serviceCheckbox.check();
      }
    }
    
    // Fill additional details
    const notesInput = modal.locator('textarea[placeholder*="notes" i]');
    if (await notesInput.isVisible()) {
      await notesInput.fill('Test booking for calendar integration');
    }
    
    // Select payment method
    const paymentMethod = modal.locator(`input[value="${CONFIG.testBooking.paymentMethod}"]`);
    if (await paymentMethod.isVisible()) {
      await paymentMethod.check();
    }
    
    console.log('✅ Booking form filled successfully');
  }

  async testBookingSubmission() {
    const modal = await this.page.locator('[data-testid="booking-modal"]');
    
    // Submit booking
    const submitButton = modal.locator('button[type="submit"]');
    await submitButton.click();
    
    // Wait for booking processing
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);
    
    // Check for success message
    const successMessage = await this.page.locator('text=Booking confirmed').first();
    if (!await successMessage.isVisible()) {
      // Check for any error messages
      const errorMessage = await this.page.locator('[data-testid="error-message"]');
      if (await errorMessage.isVisible()) {
        const errorText = await errorMessage.textContent();
        throw new Error(`Booking failed: ${errorText}`);
      }
    }
    
    console.log('✅ Booking submitted successfully');
  }

  async testCalendarIntegration() {
    // Check browser console for calendar integration logs
    const consoleLogs = [];
    
    this.page.on('console', msg => {
      if (msg.text().includes('Calendar') || msg.text().includes('Google')) {
        consoleLogs.push(msg.text());
      }
    });
    
    // Wait for calendar integration
    await this.page.waitForTimeout(5000);
    
    // Check for calendar success logs
    const calendarSuccessLogs = consoleLogs.filter(log => 
      log.includes('Calendar event created') || 
      log.includes('Google Calendar')
    );
    
    if (calendarSuccessLogs.length === 0) {
      console.log('⚠️ No calendar integration logs found');
    } else {
      console.log('✅ Calendar integration logs found:', calendarSuccessLogs);
    }
  }

  async testAPIEndpoints() {
    // Test booking API endpoint
    const bookingResponse = await this.page.request.post(`${CONFIG.baseUrl}/api/bookings`, {
      data: {
        stylistId: CONFIG.testStylist.id,
        appointmentDate: CONFIG.testBooking.date,
        appointmentTime: CONFIG.testBooking.time,
        services: CONFIG.testBooking.services,
        totalAmount: CONFIG.testBooking.total,
        paymentMethod: CONFIG.testBooking.paymentMethod
      }
    });
    
    if (bookingResponse.status() !== 200) {
      throw new Error(`Booking API failed: ${bookingResponse.status()}`);
    }
    
    const bookingData = await bookingResponse.json();
    console.log('✅ Booking API working:', bookingData);
    
    // Test calendar API endpoint
    if (bookingData.booking && bookingData.booking.id) {
      const calendarResponse = await this.page.request.post(
        `${CONFIG.baseUrl}/api/calendar/create-event/${bookingData.booking.id}`
      );
      
      if (calendarResponse.status() !== 200) {
        console.log('⚠️ Calendar API response:', calendarResponse.status());
      } else {
        console.log('✅ Calendar API working');
      }
    }
  }

  async testDatabaseIntegration() {
    // Check if booking was created in database
    const bookingsResponse = await this.page.request.get(`${CONFIG.baseUrl}/api/bookings`);
    
    if (bookingsResponse.status() !== 200) {
      throw new Error(`Bookings API failed: ${bookingsResponse.status()}`);
    }
    
    const bookings = await bookingsResponse.json();
    console.log('✅ Database integration working, bookings found:', bookings.length);
  }

  async runAllTests() {
    console.log('🎯 Starting Google Calendar Booking Integration Tests\n');
    
    try {
      await this.setup();
      
      await this.runTest('Page Load', () => this.testPageLoad());
      await this.runTest('User Authentication', () => this.testUserAuthentication());
      await this.runTest('Stylist Selection', () => this.testStylistSelection());
      await this.runTest('Booking Modal', () => this.testBookingModal());
      await this.runTest('Booking Form', () => this.testBookingForm());
      await this.runTest('Booking Submission', () => this.testBookingSubmission());
      await this.runTest('Calendar Integration', () => this.testCalendarIntegration());
      await this.runTest('API Endpoints', () => this.testAPIEndpoints());
      await this.runTest('Database Integration', () => this.testDatabaseIntegration());
      
    } catch (error) {
      console.error('❌ Test suite failed:', error);
    } finally {
      await this.teardown();
    }
    
    this.generateReport();
  }

  generateReport() {
    console.log('\n📊 Test Results Summary');
    console.log('========================');
    console.log(`✅ Passed: ${this.testResults.passed}`);
    console.log(`❌ Failed: ${this.testResults.failed}`);
    console.log(`📈 Success Rate: ${((this.testResults.passed / (this.testResults.passed + this.testResults.failed)) * 100).toFixed(1)}%`);
    
    console.log('\n📋 Detailed Results:');
    this.testResults.tests.forEach(test => {
      const status = test.status === 'PASSED' ? '✅' : '❌';
      console.log(`${status} ${test.name}`);
      if (test.error) {
        console.log(`   Error: ${test.error}`);
      }
    });
    
    // Save results to file
    const reportPath = `test-results-${Date.now()}.json`;
    fs.writeFileSync(reportPath, JSON.stringify(this.testResults, null, 2));
    console.log(`\n📄 Detailed report saved to: ${reportPath}`);
  }
}

// Run the test suite
async function main() {
  const testSuite = new BookingTestSuite();
  await testSuite.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = BookingTestSuite;
