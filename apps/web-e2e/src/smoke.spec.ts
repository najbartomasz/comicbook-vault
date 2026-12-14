import { expect, test } from '@playwright/test';

test.describe('smoke', () => {
    test('loads the page with its main region and toolbar title', async ({ page }) => {
        // Given the running app
        // When the home page is opened
        await page.goto('/');

        // Then the main region and the app name are visible
        await expect(page.getByRole('main')).toBeVisible();
        await expect(page.locator('mat-toolbar')).toHaveText('comicbook-vault');
    });

    test('reaches the api health check through the web proxy', async ({ request }) => {
        // Given the running app
        // When the health check is requested on the web origin
        const response = await request.get('/api/health');

        // Then the proxy passes it to the api, which answers that it is healthy
        expect(response.ok()).toBe(true);
        expect(await response.json()).toEqual({ status: 'ok' });
    });
});
