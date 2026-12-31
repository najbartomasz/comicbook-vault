import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Every route of the app. A new page is added here.
const pagePaths = ['/'];
const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('accessibility', () => {
    for (const pagePath of pagePaths) {
        test(`has no WCAG violation on ${pagePath}`, async ({ page }) => {
            // Given the page, with its content shown
            await page.goto(pagePath);
            // The router puts the component of the page right after its outlet
            await expect(page.locator('main router-outlet + *')).toBeAttached();

            // When it is scanned
            const { violations } = await new AxeBuilder({ page }).withTags(wcagTags).analyze();

            // Then nothing is reported
            expect(violations.map(({ id, help, nodes }) => ({ id, help, targets: nodes.map(({ target }) => target) }))).toEqual([]);
        });
    }
});
