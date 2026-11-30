import path from 'node:path';

import { nxE2EPreset } from '@nx/playwright/preset';
import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env['CI']);
const workspaceRoot = path.join(import.meta.dirname, '../..');
const webUrl = 'http://localhost:4200';
const baseURL = process.env['BASE_URL'] ?? webUrl;

export default defineConfig({
    ...nxE2EPreset(import.meta.dirname, { testDir: './src' }),
    use: {
        baseURL,
        trace: 'on-first-retry',
    },
    webServer: {
        command: isCI ? 'pnpm exec nx run web:serve-static' : 'pnpm exec nx run web:serve',
        url: webUrl,
        reuseExistingServer: !isCI,
        cwd: workspaceRoot,
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
