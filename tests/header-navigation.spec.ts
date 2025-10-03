import { test, expect } from '@playwright/test';

const unique = Date.now();
const baseUrl = process.env.BASE_URL || 'http://localhost:8081';

const newClient = {
  firstName: 'Test',
  lastName: `Client-${unique}`,
  email: `test.client+${unique}@example.com`,
  password: `TestClient!${unique}`,
};

const newStylist = {
  firstName: 'Test',
  lastName: `Stylist-${unique}`,
  email: `test.stylist+${unique}@example.com`,
  password: `TestStylist!${unique}`,
};

test.describe('Header Navigation', () => {
  test('should navigate to client profile for a client user', async ({ page }) => {
    await page.goto(`${baseUrl}/sign-up/client`);

    await page.getByRole('textbox', { name: 'First Name' }).fill(newClient.firstName);
    await page.getByRole('textbox', { name: 'Last Name' }).fill(newClient.lastName);
    await page.getByRole('textbox', { name: 'Email' }).fill(newClient.email);
    await page.getByRole('textbox', { name: 'Password' }).fill(newClient.password);
    await page.getByRole('button', { name: 'Continue' }).click();

    // Wait for navigation to the main page after login
    await expect(page).toHaveURL(`${baseUrl}/`);

    // Find and click the scissors button
    await page.getByRole('button', { name: 'scissors' }).click();

    // Verify navigation to the client profile page
    await expect(page).toHaveURL(`${baseUrl}/edit-client-profile`);
  });

  test('should navigate to stylist profile for a stylist user', async ({ page }) => {
    await page.goto(`${baseUrl}/sign-up/stylist`);

    // This will likely be a multi-step form, adjust as needed
    await page.getByRole('textbox', { name: 'First Name' }).fill(newStylist.firstName);
    await page.getByRole('textbox', { name: 'Last Name' }).fill(newStylist.lastName);
    await page.getByRole('textbox', { name: 'Email' }).fill(newStylist.email);
    await page.getByRole('textbox', { name: 'Password' }).fill(newStylist.password);
    await page.getByRole('button', { name: 'Continue' }).click();

    // Wait for navigation to the main page after login
    await expect(page).toHaveURL(`${baseUrl}/`);

    // Find and click the scissors button
    await page.getByRole('button', { name: 'scissors' }).click();

    // Verify navigation to the stylist profile page
    await expect(page).toHaveURL(`${baseUrl}/edit-stylist-profile`);
  });
});
