
import { test, expect } from '@playwright/test';

const unique = Date.now();
const baseUrl = process.env.BASE_URL || 'http://localhost:8081';

const newClient = {
  firstName: 'Chris',
  lastName: `Client-${unique}`,
  email: `chris.client+${unique}@example.com`,
  password: `StrandlyClient!${unique}`,
};

const newStylist = {
  firstName: 'Sam',
  lastName: `Stylist-${unique}`,
  email: `sam.stylist+${unique}@example.com`,
  password: `StrandlyStylist!${unique}`,
};

test.describe('Signup E2E', () => {
  test('should allow a new client to sign up successfully', async ({ page }) => {
    await page.goto(`${baseUrl}/signup`);

    await page.getByRole('button', { name: "I'm a Client" }).click();

    await expect(page.getByText('Create Client Account')).toBeVisible();

    await page.getByRole('textbox', { name: 'First Name *' }).fill(newClient.firstName);
    await page.getByRole('textbox', { name: 'Last Name *' }).fill(newClient.lastName);
    await page.getByRole('textbox', { name: 'Email Address *' }).fill(newClient.email);
    await page.getByRole('textbox', { name: 'Password *' }).fill(newClient.password);
    await page.getByRole('textbox', { name: 'Confirm Password *' }).fill(newClient.password);
    
    await page.getByRole('button', { name: 'Create Client Account' }).click();

    await expect(page.getByText('Complete Your Profile')).toBeVisible({ timeout: 15000 });
    await expect(page).toHaveURL(`${baseUrl}/onboarding/client`);
  });

  test('should allow a new stylist to sign up successfully', async ({ page }) => {
    await page.goto(`${baseUrl}/signup`);

    await page.getByRole('button', { name: "I'm a Stylist" }).click();

    await expect(page.getByText('Create Stylist Account')).toBeVisible();

    await page.getByRole('textbox', { name: 'First Name *' }).fill(newStylist.firstName);
    await page.getByRole('textbox', { name: 'Last Name *' }).fill(newStylist.lastName);
    await page.getByRole('textbox', { name: 'Email Address *' }).fill(newStylist.email);
    await page.getByRole('textbox', { name: 'Password *' }).fill(newStylist.password);
    await page.getByRole('textbox', { name: 'Confirm Password *' }).fill(newStylist.password);

    await page.getByRole('button', { name: 'Create Stylist Account' }).click();

    await expect(page.getByText('Complete Your Stylist Profile')).toBeVisible({ timeout: 15000 });
    await expect(page).toHaveURL(`${baseUrl}/onboarding/stylist`);
  });
});
