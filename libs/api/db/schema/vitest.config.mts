import { defineConfig } from 'vitest/config';

// Every layer folder must be covered in full. Barrels, specs and test helpers are not code under test.
const layerThreshold = { lines: 100, branches: 100, functions: 100, statements: 100 };

export default defineConfig({
    root: import.meta.dirname,
    resolve: { tsconfigPaths: true },
    test: {
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        globals: false,
        passWithNoTests: true,
        // Coverage is switched on by the nx test target (--coverage), so a plain vitest run during TDD is not held to the thresholds
        coverage: {
            provider: 'v8',
            include: ['src/**/*.ts'],
            exclude: ['src/testing/**', 'src/*/index.ts', '**/*.spec.ts'],
            reporter: ['text-summary', ['lcov', { projectRoot: '../../../..' }]],
            reportsDirectory: '../../../../coverage/libs/api/db/schema',
            thresholds: { 'src/infrastructure/**': layerThreshold },
        },
    },
});
