import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from './config';

describe('loadConfig', () => {
    it('uses local defaults when the environment is empty', () => {
        // Given
        const environment = {};

        // When
        const config = loadConfig(environment);

        // Then
        expect(config).toEqual({
            host: '127.0.0.1',
            port: 3000,
            dbPath: path.resolve('data/vault.db'),
            coversDir: path.resolve('data/covers'),
        });
    });

    it('takes every value from the environment when it is set', () => {
        // Given
        const databasePath = path.resolve('somewhere', 'other.db');
        const coversDirectory = path.resolve('somewhere', 'covers');
        const environment = { CBV_HOST: '0.0.0.0', CBV_PORT: '8080', CBV_DB_PATH: databasePath, CBV_COVERS_DIR: coversDirectory };

        // When
        const config = loadConfig(environment);

        // Then
        expect(config).toEqual({ host: '0.0.0.0', port: 8080, dbPath: databasePath, coversDir: coversDirectory });
    });

    it('resolves relative paths against the working directory', () => {
        // Given
        const environment = { CBV_DB_PATH: 'var/my.db', CBV_COVERS_DIR: 'var/images' };

        // When
        const config = loadConfig(environment);

        // Then
        expect(config.dbPath).toBe(path.resolve(process.cwd(), 'var/my.db'));
        expect(config.coversDir).toBe(path.resolve(process.cwd(), 'var/images'));
    });

    it('rejects a port that is not a number with a readable error', () => {
        // Given
        const environment = { CBV_PORT: 'abc' };

        // When
        const load = (): unknown => loadConfig(environment);

        // Then
        expect(load).toThrow(/CBV_PORT/);
    });

    it('rejects a port outside the valid range', () => {
        // Given
        const environment = { CBV_PORT: '70000' };

        // When
        const load = (): unknown => loadConfig(environment);

        // Then
        expect(load).toThrow(/CBV_PORT/);
    });
});
