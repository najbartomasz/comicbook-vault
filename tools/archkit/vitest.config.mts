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
            exclude: ['**/*.spec.ts'],
            reporter: ['text-summary', ['lcov', { projectRoot: '../..' }]],
            reportsDirectory: '../../coverage/tools/archkit',
            // Below 100 because the generators and the canary harness guard against files that Nx always writes and
            // child processes that fail; no test provokes those cases. Most of them are branches.
            thresholds: { lines: 95, branches: 80, functions: 95, statements: 95 },
        },
    },
});
