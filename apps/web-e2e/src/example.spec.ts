import { expect, test } from '@playwright/test';

test('shows the welcome heading', async ({ page }) => {
    // When
    await page.goto('/');

    // Then
    await expect(page.locator('h1')).toContainText('Welcome');
});
