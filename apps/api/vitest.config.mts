import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: import.meta.dirname,
    test: {
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        globals: false,
        coverage: {
            provider: 'v8',
            reportsDirectory: '../../coverage/apps/api',
        },
    },
});
