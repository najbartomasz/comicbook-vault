import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: import.meta.dirname,
    resolve: { tsconfigPaths: true },
    test: {
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        globals: false,
        // The generator specs build real Nx workspaces, which is slow on a shared CI runner; a describe timeout does not cover hooks
        testTimeout: 30_000,
        hookTimeout: 30_000,
        // Coverage is switched on by the nx test target (--coverage), so a plain vitest run during TDD is not held to the thresholds
        coverage: {
            provider: 'v8',
            include: ['src/**/*.ts'],
            exclude: ['src/testing/**', '**/*.spec.ts'],
            reporter: ['text-summary', ['lcov', { projectRoot: '../..' }]],
            reportsDirectory: '../../coverage/tools/archkit',
            thresholds: { 100: true },
        },
    },
});
