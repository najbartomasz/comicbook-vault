import { defineConfig } from 'vitest/config';

// Stryker runs every project's specs through one Vitest config. Each library is a project, and Vitest loads its own
// vitest.config.mts, so the specs of a library cover all of its layer folders.
export default defineConfig({
    test: { projects: ['libs/api/*/*', 'apps/api'] },
});
