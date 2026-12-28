import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'drizzle-kit';

// The db targets run from the workspace root, so these paths are relative to it.
const databasePath = process.env['CBV_DB_PATH'] ?? 'data/vault.db';
// SQLite creates the database file, but not its folder.
mkdirSync(path.dirname(databasePath), { recursive: true });

export default defineConfig({
    dialect: 'sqlite',
    schema: './libs/api/db/schema/src/infrastructure/schema.ts',
    out: './apps/api/migrations',
    dbCredentials: {
        url: databasePath,
    },
});
