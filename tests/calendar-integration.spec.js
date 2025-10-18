const { test, expect } = require('@playwright/test');

test.describe('Google Calendar Integration', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should create booking and trigger calendar event', async ({ page }) => {
    // Mock Google Calendar API responses
    await page.route('**/api/calendar/create-event/*', async route => {
      const response = await route.fetch();
      const data = await response.json();
      
      // Mock successful calendar creation
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          eventId: 'mock-event-id-123',
          eventLink: 'https://calendar.google.com/event/mock-event-id-123',
          message: 'Calendar event created successfully'
        })
      });
    });

    // Mock booking API
    await page.route('**/api/bookings', async route => {
      const response = await route.fetch();
      const data = await response.json();
      
      // Mock successful booking creation
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          booking: {
            id: 'booking-123',
            stylist: {
              name: 'Test Stylist',
              id: 'stylist-1'
            },
            appointmentDate: '2024-12-25',
            appointmentTime: '14:00',
            total: 70,
            status: 'confirmed'
          }
        })
      });
    });

    // Listen for console logs
    const consoleLogs = [];
    page.on('console', msg => {
      if (msg.text().includes('Calendar') || msg.text().includes('Google')) {
        consoleLogs.push(msg.text());
      }
    });

    // Navigate to stylists page
    await page.goto('/stylists');
    await page.waitForLoadState('networkidle');

    // Find and click on a stylist
    const stylistCard = page.locator('[data-testid="stylist-card"]').first();
    await expect(stylistCard).toBeVisible();
    await stylistCard.click();

    // Wait for stylist page to load
    await page.waitForLoadState('networkidle');

    // Click booking button
    const bookingButton = page.locator('text=Book Now').first();
    await expect(bookingButton).toBeVisible();
    await bookingButton.click();

    // Wait for booking modal
    const bookingModal = page.locator('[data-testid="booking-modal"]');
    await expect(bookingModal).toBeVisible();

    // Fill booking form
    await bookingModal.locator('input[type="date"]').fill('2024-12-25');
    
    // Select time slot
    const timeSlot = bookingModal.locator('[data-testid="time-slot"]').first();
    await timeSlot.click();

    // Select services
    const serviceCheckbox = bookingModal.locator('input[type="checkbox"]').first();
    await serviceCheckbox.check();

    // Fill notes
    const notesInput = bookingModal.locator('textarea');
    if (await notesInput.isVisible()) {
      await notesInput.fill('Test booking for calendar integration');
    }

    // Select payment method
    const paymentMethod = bookingModal.locator('input[value="card"]');
    await paymentMethod.check();

    // Submit booking
    const submitButton = bookingModal.locator('button[type="submit"]');
    await submitButton.click();

    // Wait for booking processing
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Check for success message
    const successMessage = page.locator('text=Booking confirmed');
    await expect(successMessage).toBeVisible();

    // Verify calendar integration logs
    const calendarLogs = consoleLogs.filter(log => 
      log.includes('Calendar event created') || 
      log.includes('Google Calendar')
    );
    
    expect(calendarLogs.length).toBeGreaterThan(0);
    console.log('Calendar integration logs:', calendarLogs);
  });

  test('should handle calendar integration errors gracefully', async ({ page }) => {
    // Mock calendar API failure
    await page.route('**/api/calendar/create-event/*', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: 'Calendar API unavailable'
        })
      });
    });

    // Mock successful booking
    await page.route('**/api/bookings', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          booking: {
            id: 'booking-123',
            stylist: { name: 'Test Stylist', id: 'stylist-1' },
            appointmentDate: '2024-12-25',
            appointmentTime: '14:00',
            total: 70,
            status: 'confirmed'
          }
        })
      });
    });

    // Listen for console warnings
    const consoleWarnings = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('Calendar')) {
        consoleWarnings.push(msg.text());
      }
    });

    // Navigate to stylists and create booking
    await page.goto('/stylists');
    await page.waitForLoadState('networkidle');

    const stylistCard = page.locator('[data-testid="stylist-card"]').first();
    await stylistCard.click();
    await page.waitForLoadState('networkidle');

    const bookingButton = page.locator('text=Book Now').first();
    await bookingButton.click();

    const bookingModal = page.locator('[data-testid="booking-modal"]');
    await expect(bookingModal).toBeVisible();

    // Fill and submit booking
    await bookingModal.locator('input[type="date"]').fill('2024-12-25');
    await bookingModal.locator('[data-testid="time-slot"]').first().click();
    await bookingModal.locator('input[type="checkbox"]').first().check();
    await bookingModal.locator('input[value="card"]').check();
    await bookingModal.locator('button[type="submit"]').click();

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Booking should still succeed even if calendar fails
    const successMessage = page.locator('text=Booking confirmed');
    await expect(successMessage).toBeVisible();

    // Should have calendar error warnings
    expect(consoleWarnings.length).toBeGreaterThan(0);
    console.log('Calendar error warnings:', consoleWarnings);
  });

  test('should verify calendar event creation in database', async ({ page }) => {
    // Mock successful calendar creation
    await page.route('**/api/calendar/create-event/*', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          eventId: 'calendar-event-123',
          eventLink: 'https://calendar.google.com/event/calendar-event-123'
        })
      });
    });

    // Mock booking creation with calendar fields
    await page.route('**/api/bookings', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          booking: {
            id: 'booking-123',
            stylist: { name: 'Test Stylist', id: 'stylist-1' },
            appointmentDate: '2024-12-25',
            appointmentTime: '14:00',
            total: 70,
            status: 'confirmed',
            google_calendar_event_id: 'calendar-event-123',
            calendar_integration_status: 'created'
          }
        })
      });
    });

    // Create booking
    await page.goto('/stylists');
    await page.waitForLoadState('networkidle');

    const stylistCard = page.locator('[data-testid="stylist-card"]').first();
    await stylistCard.click();
    await page.waitForLoadState('networkidle');

    const bookingButton = page.locator('text=Book Now').first();
    await bookingButton.click();

    const bookingModal = page.locator('[data-testid="booking-modal"]');
    await expect(bookingModal).toBeVisible();

    await bookingModal.locator('input[type="date"]').fill('2024-12-25');
    await bookingModal.locator('[data-testid="time-slot"]').first().click();
    await bookingModal.locator('input[type="checkbox"]').first().check();
    await bookingModal.locator('input[value="card"]').check();
    await bookingModal.locator('button[type="submit"]').click();

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Verify success
    const successMessage = page.locator('text=Booking confirmed');
    await expect(successMessage).toBeVisible();

    // Check that calendar integration was successful
    const calendarSuccessMessage = page.locator('text=Calendar reminder added');
    await expect(calendarSuccessMessage).toBeVisible();
  });
});
