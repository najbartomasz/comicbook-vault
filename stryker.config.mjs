export default {
    // pnpm does not link the runner next to the core, so the default plugin glob finds nothing.
    plugins: ['@stryker-mutator/vitest-runner'],
    testRunner: 'vitest',
    vitest: { configFile: 'vitest.mutation.config.mjs' },
    mutate: ['libs/api/*/*/src/**/*.ts', 'apps/api/src/**/*.ts', '!apps/api/src/main.ts', '!**/*.spec.ts', '!**/index.ts'],
};
