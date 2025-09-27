import { test, expect } from '@playwright/test';

test.describe('Authentication E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:8081');
  });

  test.describe('Login Flow', () => {
    test('should display login page correctly', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await expect(page.getByText('Welcome Back')).toBeVisible();
      await expect(page.getByText('Sign in to your Strandly account')).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Email Address' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Google' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Facebook' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    });

    test('should show validation errors for empty fields', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('button', { name: 'Sign In' }).click();
      
      await expect(page.getByText('Email is required')).toBeVisible();
      await expect(page.getByText('Password is required')).toBeVisible();
    });

    test('should handle email/password login attempt', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('textbox', { name: 'Email Address' }).fill('test@example.com');
      await page.getByRole('textbox', { name: 'Password' }).fill('password123');
      await page.getByRole('button', { name: 'Sign In' }).click();
      
      // Should show error since credentials are invalid
      await expect(page.getByText('Invalid API key')).toBeVisible();
    });

    test('should redirect to Google OAuth', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('button', { name: 'Google' }).click();
      
      // Should redirect to Supabase OAuth
      await expect(page).toHaveURL(/supabase\.co\/auth\/v1\/authorize/);
      await expect(page.url()).toContain('provider=google');
      await expect(page.url()).toContain('redirect_to=http%3A%2F%2Flocalhost%3A8081%2Fauth%2Fcallback');
    });

    test('should redirect to Facebook OAuth', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('button', { name: 'Facebook' }).click();
      
      // Should redirect to Supabase OAuth
      await expect(page).toHaveURL(/supabase\.co\/auth\/v1\/authorize/);
      await expect(page.url()).toContain('provider=facebook');
      await expect(page.url()).toContain('redirect_to=http%3A%2F%2Flocalhost%3A8081%2Fauth%2Fcallback');
    });
  });

  test.describe('Signup Flow', () => {
    test('should display signup page correctly', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await expect(page.getByText('Join Strandly')).toBeVisible();
      await expect(page.getByText("I'm a Stylist")).toBeVisible();
      await expect(page.getByText("I'm a Client")).toBeVisible();
    });

    test('should show stylist signup form', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByText("I'm a Stylist").click();
      
      await expect(page.getByText('Create Stylist Account')).toBeVisible();
      await expect(page.getByText('Join our community of professional Afro hair stylists')).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'First Name *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Last Name *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Email Address *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Password *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Confirm Password *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Location (City, Country) *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Bio *' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Create Stylist Account' })).toBeVisible();
    });

    test('should show client signup form', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByText("I'm a Client").click();
      
      await expect(page.getByText('Create Client Account')).toBeVisible();
      await expect(page.getByText('Find and book the perfect stylist for you')).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'First Name *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Last Name *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Email Address *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Password *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Confirm Password *' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Location (City, Country) *' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Create Client Account' })).toBeVisible();
    });

    test('should validate stylist signup form', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByText("I'm a Stylist").click();
      
      // Try to submit empty form
      await page.getByRole('button', { name: 'Create Stylist Account' }).click();
      
      // Should show validation errors
      await expect(page.getByText('First Name is required')).toBeVisible();
      await expect(page.getByText('Last Name is required')).toBeVisible();
      await expect(page.getByText('Email is required')).toBeVisible();
      await expect(page.getByText('Password is required')).toBeVisible();
    });

    test('should validate client signup form', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByText("I'm a Client").click();
      
      // Try to submit empty form
      await page.getByRole('button', { name: 'Create Client Account' }).click();
      
      // Should show validation errors
      await expect(page.getByText('First Name is required')).toBeVisible();
      await expect(page.getByText('Last Name is required')).toBeVisible();
      await expect(page.getByText('Email is required')).toBeVisible();
      await expect(page.getByText('Password is required')).toBeVisible();
    });

    test('should handle stylist signup attempt', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByText("I'm a Stylist").click();
      
      // Fill form
      await page.getByRole('textbox', { name: 'First Name *' }).fill('John');
      await page.getByRole('textbox', { name: 'Last Name *' }).fill('Doe');
      await page.getByRole('textbox', { name: 'Email Address *' }).fill('stylist@example.com');
      await page.getByRole('textbox', { name: 'Password *' }).fill('password123');
      await page.getByRole('textbox', { name: 'Confirm Password *' }).fill('password123');
      await page.getByRole('textbox', { name: 'Location (City, Country) *' }).fill('London, UK');
      await page.getByRole('textbox', { name: 'Bio *' }).fill('Professional hair stylist');
      
      await page.getByRole('button', { name: 'Create Stylist Account' }).click();
      
      // Should show error since Supabase is not configured
      await expect(page.getByText('Invalid API key')).toBeVisible();
    });

    test('should handle client signup attempt', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByText("I'm a Client").click();
      
      // Fill form
      await page.getByRole('textbox', { name: 'First Name *' }).fill('Jane');
      await page.getByRole('textbox', { name: 'Last Name *' }).fill('Smith');
      await page.getByRole('textbox', { name: 'Email Address *' }).fill('client@example.com');
      await page.getByRole('textbox', { name: 'Password *' }).fill('password123');
      await page.getByRole('textbox', { name: 'Confirm Password *' }).fill('password123');
      await page.getByRole('textbox', { name: 'Location (City, Country) *' }).fill('Paris, France');
      
      await page.getByRole('button', { name: 'Create Client Account' }).click();
      
      // Should show error since Supabase is not configured
      await expect(page.getByText('Invalid API key')).toBeVisible();
    });
  });

  test.describe('Navigation', () => {
    test('should navigate between login and signup', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      // Navigate to signup
      await page.getByRole('link', { name: 'Sign up' }).click();
      await expect(page).toHaveURL('http://localhost:8081/signup');
      
      // Navigate back to login
      await page.getByRole('link', { name: 'Sign in' }).click();
      await expect(page).toHaveURL('http://localhost:8081/login');
    });

    test('should navigate back to home from login', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('link', { name: 'Back to Home' }).click();
      await expect(page).toHaveURL('http://localhost:8081/');
    });

    test('should navigate back to home from signup', async ({ page }) => {
      await page.goto('http://localhost:8081/signup');
      
      await page.getByRole('link', { name: 'Back to Home' }).click();
      await expect(page).toHaveURL('http://localhost:8081/');
    });
  });

  test.describe('OAuth Callback', () => {
    test('should handle OAuth callback page', async ({ page }) => {
      await page.goto('http://localhost:8081/auth/callback');
      
      // Should show loading state
      await expect(page.getByText('Completing authentication...')).toBeVisible();
    });
  });

  test.describe('Error Handling', () => {
    test('should handle network errors gracefully', async ({ page }) => {
      // Mock network failure
      await page.route('**/auth/v1/authorize*', route => route.abort());
      
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('button', { name: 'Google' }).click();
      
      // Should handle the error gracefully
      await expect(page.getByText('Google sign in failed')).toBeVisible();
    });

    test('should show appropriate error messages', async ({ page }) => {
      await page.goto('http://localhost:8081/login');
      
      await page.getByRole('textbox', { name: 'Email Address' }).fill('invalid-email');
      await page.getByRole('textbox', { name: 'Password' }).fill('123');
      await page.getByRole('button', { name: 'Sign In' }).click();
      
      // Should show validation errors
      await expect(page.getByText('Please enter a valid email address')).toBeVisible();
      await expect(page.getByText('Password must be at least 6 characters')).toBeVisible();
    });
  });
});

