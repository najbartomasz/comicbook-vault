import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { nxE2EPreset } from '@nx/playwright/preset';
import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

// The ports differ from the dev ones, so a run never meets a dev server that points at the real collection.
const apiPort = '3100';
const webPort = '4300';
const isCI = Boolean(process.env['CI']);

// Set on process.env, so the worker processes that reload this file keep using the same folder.
const dataFolder = (process.env['E2E_DATA_DIR'] ??= mkdtempSync(path.join(tmpdir(), 'cbv-e2e-')));

const preset = nxE2EPreset(import.meta.dirname, { testDir: './src', openHtmlReport: 'never' });

export default defineConfig({
    ...preset,
    fullyParallel: true,
    forbidOnly: isCI,
    retries: isCI ? 1 : 0,
    reporter: [...(preset.reporter as ReporterDescription[]), ['list']],
    use: { baseURL: `http://127.0.0.1:${webPort}`, trace: 'retain-on-failure' },
    // Reusing a running server would mean testing against whatever database it holds, so each run starts its own.
    webServer: [
        {
            command: 'pnpm nx run api:db-migrate && pnpm nx serve api',
            env: {
                CBV_DB_PATH: path.join(dataFolder, 'vault.db'),
                CBV_COVERS_DIR: path.join(dataFolder, 'covers'),
                CBV_PORT: apiPort,
            },
            url: `http://127.0.0.1:${apiPort}/api/health`,
            reuseExistingServer: false,
            timeout: 120_000,
        },
        {
            // Without --excludeTaskDependencies nx serve web would start api:serve first, on the real database.
            command: `pnpm nx serve web --port=${webPort} --host=127.0.0.1 --excludeTaskDependencies`,
            env: { CBV_PORT: apiPort },
            url: `http://127.0.0.1:${webPort}`,
            reuseExistingServer: false,
            timeout: 120_000,
        },
    ],
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        // The nightly run sets this; it is an input of the e2e target, so such a run is never answered from the cache.
        ...(process.env['E2E_ALL_BROWSERS']
            ? [
                  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
                  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
              ]
            : []),
    ],
});
