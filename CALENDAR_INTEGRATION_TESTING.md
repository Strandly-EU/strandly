# 📅 Google Calendar Integration Testing Guide

## Overview
This guide covers comprehensive testing of the Google Calendar integration for the Strandly booking system using Playwright and Chrome DevTools.

## 🧪 Test Suite Components

### 1. Main Test Script (`test-google-calendar-booking.js`)
- **Purpose**: End-to-end testing of the complete booking flow
- **Features**:
  - User authentication testing
  - Stylist selection and booking
  - Calendar integration verification
  - API endpoint testing
  - Database integration testing

### 2. Playwright Test Specs (`tests/calendar-integration.spec.js`)
- **Purpose**: Focused testing of calendar integration features
- **Test Cases**:
  - Calendar event creation
  - Error handling for calendar failures
  - Database verification of calendar fields

### 3. Test Runner (`run-calendar-tests.sh`)
- **Purpose**: Automated test execution with proper setup
- **Features**:
  - Dependency installation
  - Environment configuration
  - Test execution
  - Report generation

## 🚀 Running the Tests

### Prerequisites
```bash
# Install Node.js dependencies
npm install playwright @playwright/test

# Install Playwright browsers
npx playwright install

# Make test runner executable
chmod +x run-calendar-tests.sh
```

### Quick Start
```bash
# Run all tests
./run-calendar-tests.sh

# Run specific test
node test-google-calendar-booking.js

# Run Playwright tests only
npx playwright test tests/calendar-integration.spec.js --headed
```

### Test Configuration
```bash
# Environment variables
export HEADLESS=false          # Show browser during tests
export DEBUG=pw:api           # Enable Playwright debug logs
export TEST_BASE_URL=https://strandly.onrender.com
```

## 🔍 Test Scenarios

### 1. Happy Path Testing
- ✅ User navigates to stylists page
- ✅ Selects a stylist
- ✅ Opens booking modal
- ✅ Fills booking form
- ✅ Submits booking
- ✅ Calendar event is created
- ✅ Success message is displayed

### 2. Error Handling Testing
- ✅ Calendar API failure doesn't break booking
- ✅ Graceful degradation when calendar is unavailable
- ✅ Error messages are logged appropriately
- ✅ User still receives booking confirmation

### 3. API Integration Testing
- ✅ Booking API endpoint works correctly
- ✅ Calendar API endpoint responds properly
- ✅ Database integration functions correctly
- ✅ Error responses are handled gracefully

### 4. Database Verification
- ✅ Booking is saved with calendar fields
- ✅ Calendar event ID is stored
- ✅ Integration status is tracked
- ✅ Error messages are logged

## 📊 Test Results

### Expected Output
```
🎯 Starting Google Calendar Booking Integration Tests
==================================================

🚀 Setting up test environment...
✅ Test environment ready

🧪 Running test: Page Load
✅ Page Load - PASSED

🧪 Running test: User Authentication
✅ User Authentication - PASSED

🧪 Running test: Stylist Selection
✅ Stylist Selection - PASSED

🧪 Running test: Booking Modal
✅ Booking Modal - PASSED

🧪 Running test: Booking Form
✅ Booking Form - PASSED

🧪 Running test: Booking Submission
✅ Booking Submission - PASSED

🧪 Running test: Calendar Integration
✅ Calendar Integration - PASSED

🧪 Running test: API Endpoints
✅ API Endpoints - PASSED

🧪 Running test: Database Integration
✅ Database Integration - PASSED

📊 Test Results Summary
========================
✅ Passed: 9
❌ Failed: 0
📈 Success Rate: 100.0%
```

### Screenshots and Reports
- **Screenshots**: `test-screenshots/` directory
- **Test Results**: `test-results-{timestamp}.json`
- **Playwright Report**: `playwright-report/index.html`

## 🔧 Debugging

### Chrome DevTools Integration
The tests are configured to run with Chrome DevTools enabled:
- **Network Tab**: Monitor API calls
- **Console Tab**: View integration logs
- **Application Tab**: Check local storage and cookies

### Common Issues and Solutions

#### 1. Calendar API Not Responding
```javascript
// Check for calendar integration logs
const calendarLogs = consoleLogs.filter(log => 
  log.includes('Calendar event created') || 
  log.includes('Google Calendar')
);
```

#### 2. Booking Modal Not Opening
```javascript
// Wait for modal with timeout
const modal = await page.locator('[data-testid="booking-modal"]');
await expect(modal).toBeVisible({ timeout: 10000 });
```

#### 3. API Endpoint Failures
```javascript
// Mock API responses for testing
await page.route('**/api/bookings', async route => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ success: true, booking: mockBooking })
  });
});
```

## 📈 Performance Testing

### Load Testing
```bash
# Run tests with multiple workers
npx playwright test --workers=4

# Run tests in parallel
npx playwright test --fully-parallel
```

### Network Monitoring
- Monitor API response times
- Check for memory leaks
- Verify proper cleanup

## 🛠️ Customization

### Adding New Test Cases
1. Add test method to `BookingTestSuite` class
2. Call `runTest()` in `runAllTests()`
3. Update test configuration as needed

### Modifying Test Data
```javascript
const CONFIG = {
  baseUrl: 'https://strandly.onrender.com',
  testUser: {
    email: 'your-test@email.com',
    password: 'YourTestPassword123!'
  },
  testBooking: {
    date: '2024-12-25',
    time: '14:00',
    services: [
      { name: 'Hair Wash', price: 25, duration: 30 }
    ]
  }
};
```

## 📋 Checklist

### Pre-Test Setup
- [ ] Environment variables configured
- [ ] Dependencies installed
- [ ] Test data prepared
- [ ] API endpoints accessible

### During Testing
- [ ] Monitor console logs
- [ ] Check network requests
- [ ] Verify database updates
- [ ] Capture screenshots on failures

### Post-Test Verification
- [ ] Review test results
- [ ] Check generated reports
- [ ] Verify calendar events created
- [ ] Clean up test data

## 🚨 Troubleshooting

### Common Error Messages

#### "Booking modal did not open"
- Check if booking button is visible
- Verify modal selector is correct
- Wait for page to fully load

#### "Calendar API failed"
- Verify Google Calendar API credentials
- Check network connectivity
- Review API endpoint configuration

#### "Database integration failed"
- Verify database connection
- Check table schema
- Review API permissions

### Debug Commands
```bash
# Run with debug logging
DEBUG=pw:api node test-google-calendar-booking.js

# Run with browser visible
HEADLESS=false node test-google-calendar-booking.js

# Run specific test
npx playwright test tests/calendar-integration.spec.js --grep "should create booking"
```

## 📞 Support

For issues with the test suite:
1. Check the test logs
2. Review generated screenshots
3. Verify environment configuration
4. Contact the development team

---

**Happy Testing! 🎉**
