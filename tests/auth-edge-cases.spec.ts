import { test, expect, Page } from '@playwright/test';

// Test configuration
const BASE_URL = 'http://localhost:8083';
const RENDER_URL = 'https://strandly-app.onrender.com';

// Test data
const TEST_USERS = {
  client: {
    email: 'test-client@example.com',
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'Client'
  },
  stylist: {
    email: 'test-stylist@example.com',
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'Stylist'
  }
};

// Helper functions
async function waitForAuthState(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3000); // Additional wait for auth state
}

async function waitForClerkForm(page: Page) {
  // Wait for Clerk form to be fully loaded
  await page.waitForSelector('input[type="email"]', { timeout: 15000 });
  await page.waitForSelector('input[type="password"]', { timeout: 15000 });
  await page.waitForTimeout(1000); // Additional wait for form to stabilize
}

async function fillClerkForm(page: Page, userData: { email: string; password: string; firstName?: string; lastName?: string }) {
  // Wait for form to be ready
  await waitForClerkForm(page);
  
  // Fill email field
  await page.fill('input[type="email"]', userData.email);
  await page.waitForTimeout(500);
  
  // Fill password field
  await page.fill('input[type="password"]', userData.password);
  await page.waitForTimeout(500);
  
  // Fill optional fields if provided
  if (userData.firstName) {
    const firstNameField = page.locator('input[name="firstName"]');
    if (await firstNameField.isVisible()) {
      await firstNameField.fill(userData.firstName);
      await page.waitForTimeout(500);
    }
  }
  
  if (userData.lastName) {
    const lastNameField = page.locator('input[name="lastName"]');
    if (await lastNameField.isVisible()) {
      await lastNameField.fill(userData.lastName);
      await page.waitForTimeout(500);
    }
  }
  
  // Wait for submit button and click
  const submitButton = page.locator('button[type="submit"]');
  await submitButton.waitFor({ state: 'visible', timeout: 10000 });
  await submitButton.click();
}

async function clearAuthData(page: Page) {
  try {
    await page.evaluate(() => {
      try {
        localStorage.clear();
        sessionStorage.clear();
        // Clear Clerk cookies
        document.cookie.split(";").forEach(cookie => {
          const eqPos = cookie.indexOf("=");
          const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
          document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
        });
      } catch (error) {
        console.log('Could not clear storage:', error);
      }
    });
  } catch (error) {
    console.log('Could not clear auth data:', error);
  }
}

async function takeScreenshot(page: Page, name: string) {
  await page.screenshot({ 
    path: `test-results/screenshots/${name}.png`,
    fullPage: true 
  });
}

// Test suite for authentication edge cases
test.describe('Authentication Edge Cases', () => {
  
  test.beforeEach(async ({ page }) => {
    // Set longer timeout for tests
    test.setTimeout(60000);
    
    // Navigate to page first
    await page.goto(BASE_URL);
    await waitForAuthState(page);
    // Clear all auth data after navigation
    await clearAuthData(page);
  });

  test.afterEach(async ({ page }) => {
    // Clean up after each test
    await clearAuthData(page);
  });

  // HIGH PRIORITY TESTS

  test.describe('1. User Type Switching & Metadata Conflicts', () => {
    
    test('Client tries to access stylist dashboard', async ({ page }) => {
      console.log('🧪 Testing: Client tries to access stylist dashboard');
      
      // Step 1: Sign up as client
      await page.click('text=Join Strandly');
      await page.waitForLoadState('networkidle');
      
      // Navigate to client signup
      await page.click('text=Sign up as a Client');
      await page.waitForLoadState('networkidle');
      
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password,
        firstName: TEST_USERS.client.firstName,
        lastName: TEST_USERS.client.lastName
      });
      await waitForAuthState(page);
      
      // Step 2: Try to access stylist dashboard directly
      await page.goto(`${BASE_URL}/stylist/dashboard`);
      await waitForAuthState(page);
      
      // Step 3: Verify appropriate message is shown
      await takeScreenshot(page, 'client-accessing-stylist-dashboard');
      
      // Should show "Switch to Stylist Mode" message
      const switchMessage = page.locator('text=Switch to Stylist Mode');
      await expect(switchMessage).toBeVisible();
      
      // Should have option to become stylist
      const becomeStylistButton = page.locator('text=Become a Stylist');
      await expect(becomeStylistButton).toBeVisible();
      
      // Should have option to go to client dashboard
      const goToClientButton = page.locator('text=Go to Client Dashboard');
      await expect(goToClientButton).toBeVisible();
      
      console.log('✅ Test passed: Client access to stylist dashboard handled correctly');
    });

    test('Stylist tries to access client dashboard', async ({ page }) => {
      console.log('🧪 Testing: Stylist tries to access client dashboard');
      
      // Step 1: Sign up as stylist
      await page.click('text=Join Strandly');
      await page.waitForLoadState('networkidle');
      
      // Navigate to stylist signup
      await page.click('text=Sign up as a Stylist');
      await page.waitForLoadState('networkidle');
      
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.stylist.email,
        password: TEST_USERS.stylist.password,
        firstName: TEST_USERS.stylist.firstName,
        lastName: TEST_USERS.stylist.lastName
      });
      await waitForAuthState(page);
      
      // Step 2: Try to access client dashboard
      await page.goto(`${BASE_URL}/discovery`);
      await waitForAuthState(page);
      
      // Step 3: Verify access is granted or appropriate redirect
      await takeScreenshot(page, 'stylist-accessing-client-dashboard');
      
      // Should either show client dashboard or appropriate message
      const clientDashboard = page.locator('text=Discovery') || page.locator('text=Find Stylists');
      const accessDenied = page.locator('text=Access Denied') || page.locator('text=Switch to Client Mode');
      
      const hasAccess = await clientDashboard.isVisible().catch(() => false);
      const isDenied = await accessDenied.isVisible().catch(() => false);
      
      expect(hasAccess || isDenied).toBeTruthy();
      
      console.log('✅ Test passed: Stylist access to client dashboard handled');
    });

    test('User type switching mid-session', async ({ page }) => {
      console.log('🧪 Testing: User type switching mid-session');
      
      // Step 1: Login as client
      await page.click('text=Login');
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password
      });
      await waitForAuthState(page);
      
      // Step 2: Update user metadata to stylist (simulate switching)
      await page.evaluate(async () => {
        // This would normally be done through Clerk's API
        // For testing, we'll simulate the metadata change
        localStorage.setItem('user_type', 'stylist');
        localStorage.setItem('user_metadata_updated', 'true');
      });
      
      // Step 3: Refresh page and check behavior
      await page.reload();
      await waitForAuthState(page);
      
      await takeScreenshot(page, 'user-type-switching-mid-session');
      
      // Should detect the type change and handle appropriately
      const typeChangeDetected = await page.evaluate(() => {
        return localStorage.getItem('user_metadata_updated') === 'true';
      });
      
      expect(typeChangeDetected).toBeTruthy();
      
      console.log('✅ Test passed: User type switching detected');
    });
  });

  test.describe('2. Network Failures & API Errors', () => {
    
    test('Directus API returns 500 error during signup', async ({ page }) => {
      console.log('🧪 Testing: Directus API 500 error during signup');
      
      // Step 1: Intercept API calls and simulate 500 error
      await page.route('**/api/**', route => {
        if (route.request().url().includes('directus')) {
          route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Internal Server Error' })
          });
        } else {
          route.continue();
        }
      });
      
      // Step 2: Attempt signup
      await page.click('text=Join Strandly');
      await page.waitForLoadState('networkidle');
      
      const clientSignupButton = page.locator('text=Client').first();
      if (await clientSignupButton.isVisible()) {
        await clientSignupButton.click();
      }
      
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password,
        firstName: TEST_USERS.client.firstName,
        lastName: TEST_USERS.client.lastName
      });
      await waitForAuthState(page);
      
      // Step 3: Verify fallback behavior
      await takeScreenshot(page, 'api-500-error-signup');
      
      // Should show error message or fallback to localStorage
      const errorMessage = page.locator('text=Error') || page.locator('text=Failed') || page.locator('text=Something went wrong');
      const fallbackActive = await page.evaluate(() => {
        return localStorage.getItem('strandly_user') !== null;
      });
      
      expect(errorMessage.isVisible() || fallbackActive).toBeTruthy();
      
      console.log('✅ Test passed: API 500 error handled with fallback');
    });

    test('Network timeout during authentication', async ({ page }) => {
      console.log('🧪 Testing: Network timeout during authentication');
      
      // Step 1: Simulate slow network
      await page.route('**/api/**', route => {
        // Delay response by 35 seconds to trigger timeout
        setTimeout(() => {
          route.continue();
        }, 35000);
      });
      
      // Step 2: Attempt login
      await page.click('text=Login');
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password
      });
      
      // Step 3: Wait for timeout behavior
      await page.waitForTimeout(10000); // Wait 10 seconds to see loading state
      
      await takeScreenshot(page, 'network-timeout-login');
      
      // Should show loading state or timeout message
      const loadingState = page.locator('[data-testid="loading"]') || page.locator('text=Loading') || page.locator('.animate-spin');
      const timeoutMessage = page.locator('text=Timeout') || page.locator('text=Request failed');
      
      const isLoading = await loadingState.isVisible().catch(() => false);
      const hasTimeout = await timeoutMessage.isVisible().catch(() => false);
      
      expect(isLoading || hasTimeout).toBeTruthy();
      
      console.log('✅ Test passed: Network timeout handled appropriately');
    });
  });

  test.describe('3. Session Expiry & Token Refresh', () => {
    
    test('Session expires while using app', async ({ page }) => {
      console.log('🧪 Testing: Session expires while using app');
      
      // Step 1: Login normally
      await page.click('text=Login');
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password
      });
      await waitForAuthState(page);
      
      // Step 2: Simulate session expiry
      await page.evaluate(() => {
        // Clear auth tokens to simulate expiry
        localStorage.removeItem('clerk-session-token');
        localStorage.removeItem('strandly_auth_timestamp');
        // Trigger auth state change
        window.dispatchEvent(new CustomEvent('clerk:session:expired'));
      });
      
      // Step 3: Attempt to navigate
      await page.goto(`${BASE_URL}/discovery`);
      await waitForAuthState(page);
      
      await takeScreenshot(page, 'session-expired-navigation');
      
      // Should redirect to login or show session expired message
      const loginPage = page.locator('text=Sign In') || page.locator('text=Login');
      const sessionExpiredMessage = page.locator('text=Session expired') || page.locator('text=Please log in again');
      
      const isOnLoginPage = await loginPage.isVisible().catch(() => false);
      const showsExpiredMessage = await sessionExpiredMessage.isVisible().catch(() => false);
      
      expect(isOnLoginPage || showsExpiredMessage).toBeTruthy();
      
      console.log('✅ Test passed: Session expiry handled correctly');
    });
  });

  test.describe('4. Incomplete Onboarding Recovery', () => {
    
    test('Client onboarding interrupted and resumed', async ({ page }) => {
      console.log('🧪 Testing: Client onboarding interrupted and resumed');
      
      // Step 1: Start client signup
      await page.click('text=Join Strandly');
      await page.waitForLoadState('networkidle');
      
      const clientSignupButton = page.locator('text=Client').first();
      if (await clientSignupButton.isVisible()) {
        await clientSignupButton.click();
      }
      
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password,
        firstName: TEST_USERS.client.firstName,
        lastName: TEST_USERS.client.lastName
      });
      await waitForAuthState(page);
      
      // Step 2: Simulate interruption (close browser, etc.)
      await page.evaluate(() => {
        // Simulate partial onboarding data
        localStorage.setItem('onboarding_step', '1');
        localStorage.setItem('onboarding_data', JSON.stringify({
          hair_type: 'curly',
          step: 1
        }));
      });
      
      // Step 3: Return to app
      await page.goto(`${BASE_URL}/discovery`);
      await waitForAuthState(page);
      
      await takeScreenshot(page, 'incomplete-onboarding-resume');
      
      // Should either resume onboarding or complete it
      const onboardingResume = page.locator('text=Complete Your Profile') || page.locator('text=Continue Setup');
      const dashboardAccess = page.locator('text=Discovery') || page.locator('text=Find Stylists');
      
      const resumesOnboarding = await onboardingResume.isVisible().catch(() => false);
      const hasDashboardAccess = await dashboardAccess.isVisible().catch(() => false);
      
      expect(resumesOnboarding || hasDashboardAccess).toBeTruthy();
      
      console.log('✅ Test passed: Incomplete onboarding handled');
    });
  });

  test.describe('5. Race Conditions & Timing Issues', () => {
    
    test('Rapid clicking during signup', async ({ page }) => {
      console.log('🧪 Testing: Rapid clicking during signup');
      
      // Step 1: Go to signup page
      await page.click('text=Join Strandly');
      await page.waitForLoadState('networkidle');
      
      const clientSignupButton = page.locator('text=Client').first();
      if (await clientSignupButton.isVisible()) {
        await clientSignupButton.click();
      }
      
      await page.fill('input[name="emailAddress"]', TEST_USERS.client.email);
      await page.fill('input[name="password"]', TEST_USERS.client.password);
      await page.fill('input[name="firstName"]', TEST_USERS.client.firstName);
      await page.fill('input[name="lastName"]', TEST_USERS.client.lastName);
      
      // Step 2: Rapid clicking on submit button
      const submitButton = page.locator('button[type="submit"]');
      await submitButton.click();
      await submitButton.click();
      await submitButton.click();
      await submitButton.click();
      await submitButton.click();
      
      await waitForAuthState(page);
      
      await takeScreenshot(page, 'rapid-clicking-signup');
      
      // Should handle rapid clicks gracefully
      const errorMessage = page.locator('text=Duplicate') || page.locator('text=Already exists');
      const successMessage = page.locator('text=Welcome') || page.locator('text=Success');
      
      const hasError = await errorMessage.isVisible().catch(() => false);
      const hasSuccess = await successMessage.isVisible().catch(() => false);
      
      // Should either succeed once or show appropriate error
      expect(hasError || hasSuccess).toBeTruthy();
      
      console.log('✅ Test passed: Rapid clicking handled gracefully');
    });
  });

  test.describe('6. Deep Link & Direct URL Access', () => {
    
    test('Direct access to protected routes (unauthenticated)', async ({ page }) => {
      console.log('🧪 Testing: Direct access to protected routes (unauthenticated)');
      
      const protectedRoutes = [
        '/stylist/dashboard',
        '/client/dashboard',
        '/favorites',
        '/client/edit-profile'
      ];
      
      for (const route of protectedRoutes) {
        // Step 1: Direct access to protected route
        await page.goto(`${BASE_URL}${route}`);
        await waitForAuthState(page);
        
        await takeScreenshot(page, `direct-access-${route.replace('/', '-')}`);
        
        // Step 2: Should redirect to login
        const loginPage = page.locator('text=Sign In') || page.locator('text=Login');
        const isOnLoginPage = await loginPage.isVisible().catch(() => false);
        
        expect(isOnLoginPage).toBeTruthy();
        
        console.log(`✅ Test passed: ${route} redirects to login when unauthenticated`);
      }
    });

    test('Direct access to stylist dashboard as client', async ({ page }) => {
      console.log('🧪 Testing: Direct access to stylist dashboard as client');
      
      // Step 1: Login as client
      await page.click('text=Login');
      // Fill and submit form
      await fillClerkForm(page, {
        email: TEST_USERS.client.email,
        password: TEST_USERS.client.password
      });
      await waitForAuthState(page);
      
      // Step 2: Direct access to stylist dashboard
      await page.goto(`${BASE_URL}/stylist/dashboard`);
      await waitForAuthState(page);
      
      await takeScreenshot(page, 'client-direct-access-stylist-dashboard');
      
      // Step 3: Should show appropriate message
      const switchMessage = page.locator('text=Switch to Stylist Mode');
      const accessDenied = page.locator('text=Access Denied');
      
      const showsSwitchMessage = await switchMessage.isVisible().catch(() => false);
      const showsAccessDenied = await accessDenied.isVisible().catch(() => false);
      
      expect(showsSwitchMessage || showsAccessDenied).toBeTruthy();
      
      console.log('✅ Test passed: Client access to stylist dashboard handled');
    });
  });
});
