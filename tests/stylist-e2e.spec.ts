import { test, expect } from '@playwright/test';

const unique = Date.now();
const baseUrl = process.env.BASE_URL || 'http://localhost:8081';

const newStylist = {
  firstName: 'Ava',
  lastName: `Mensah-${unique}`,
  email: `ava.mensah+${unique}@example.com`,
  password: 'Test1234!@',
  userType: 'stylist',
  phone: '+49 151 1234567',
  location: 'Hamburg, Germany',
  specialties: ['Natural Hair Care', 'Protective Styles'],
  experience: '5 years',
  bio: 'Experienced stylist specializing in natural hair care and protective styles.',
  hairType: ['Type 3', 'Type 4'],
  preferredServices: ['Braids', 'Twists']
};

test.describe('Stylist signup and discovery', () => {
  test('register stylist via backend API and verify on search page', async ({ request, page }) => {
    const res = await request.post(`${baseUrl}/api/auth/register`, {
      data: newStylist,
      headers: { 'Content-Type': 'application/json' }
    });
    expect(res.ok()).toBeTruthy();

    await page.goto(`${baseUrl}/search`, { waitUntil: 'networkidle' });

    await page.getByPlaceholder('Search stylists').fill('Ava');
    await page.keyboard.press('Enter');

    await expect(page.getByText(newStylist.lastName)).toBeVisible({ timeout: 15000 });

    const card = page.getByRole('article').filter({ hasText: newStylist.lastName });
    await expect(card).toBeVisible();

    await card.click();

    await expect(page.getByText(newStylist.bio)).toBeVisible();
    await expect(page.getByText('Hamburg')).toBeVisible();
  });
});
