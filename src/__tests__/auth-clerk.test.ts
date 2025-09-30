import { test, expect } from '@playwright/test';
import { createDirectus, rest, readItems } from '@directus/sdk';

const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL;
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN;

const directus = createDirectus(DIRECTUS_URL).with(rest());

test.describe('Clerk and Directus Integration', () => {
  test('should create a new user in Directus when a user signs up in Clerk', async ({ page }) => {
    const email = `testuser_${Date.now()}@test.com`;
    const password = 'password123';

    await page.goto('/sign-up');
    await expect(page.locator('.cl-card')).toBeVisible();

    // Wait for the user to be created in Directus
    await page.waitForTimeout(5000);

    const users = await directus.request(
      readItems('directus_users', {
        filter: { email: { _eq: email } },
      })
    );

    expect(users.length).toBe(1);
    expect(users[0].email).toBe(email);
  });
});
