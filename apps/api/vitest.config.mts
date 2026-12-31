import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: import.meta.dirname,
    resolve: { tsconfigPaths: true },
    test: {
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        globals: false,
        // Coverage is switched on by the nx test target (--coverage), so a plain vitest run during TDD is not held to the thresholds
        coverage: {
            provider: 'v8',
            include: ['src/**/*.ts'],
            // main.ts only hands NestFactory's app to startApp, which is tested
            exclude: ['src/main.ts'],
            reporter: ['text-summary', ['lcov', { projectRoot: '../..' }]],
            reportsDirectory: '../../coverage/apps/api',
            thresholds: { 100: true },
        },
    },
});
