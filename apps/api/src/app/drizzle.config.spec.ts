import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const workspaceRoot = path.resolve(import.meta.dirname, '../../../..');
const drizzleKit = path.join(workspaceRoot, 'node_modules/drizzle-kit/bin.cjs');

describe('drizzle config', () => {
    let temporaryFolder: string;

    beforeEach(() => {
        temporaryFolder = mkdtempSync(path.join(tmpdir(), 'cbv-migrate-'));
    });

    afterEach(() => {
        rmSync(temporaryFolder, { recursive: true, force: true });
    });

    it('migrates a database whose folder does not exist yet', () => {
        // Given
        const databasePath = path.join(temporaryFolder, 'missing', 'vault.db');

        // When
        const migration = spawnSync(process.execPath, [drizzleKit, 'migrate', '--config', 'apps/api/drizzle.config.ts'], {
            cwd: workspaceRoot,
            env: { ...process.env, CBV_DB_PATH: databasePath },
            encoding: 'utf8',
        });

        // Then
        expect(migration.status, `${migration.stdout}${migration.stderr}`).toBe(0);
        expect(existsSync(databasePath)).toBe(true);
    });
});
