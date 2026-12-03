import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: import.meta.dirname,
    resolve: { tsconfigPaths: true },
    test: {
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        globals: false,
        // The plugin has no spec yet; remove this with the first spec so an empty test run fails again
        passWithNoTests: true,
    },
});
