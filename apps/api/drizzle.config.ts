import { defineConfig } from 'drizzle-kit';

// The db targets run from the workspace root, so these paths are relative to it.
export default defineConfig({
    dialect: 'sqlite',
    schema: './libs/api/db/schema/src/infrastructure/schema.ts',
    out: './apps/api/migrations',
    dbCredentials: {
        url: process.env['CBV_DB_PATH'] ?? 'data/vault.db',
    },
});
