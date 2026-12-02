import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DATABASE, type Database } from '@cbv/api/db/schema/infrastructure';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

describe('AppModule', () => {
    let app: INestApplication | undefined;
    let temporaryFolder: string;
    let databasePath: string;

    beforeEach(async () => {
        // Given the full application module, set up as main.ts sets it up,
        // with its database in a temporary folder that does not exist yet
        temporaryFolder = mkdtempSync(path.join(tmpdir(), 'cbv-api-'));
        databasePath = path.join(temporaryFolder, 'nested', 'vault.db');
        vi.stubEnv('CBV_DB_PATH', databasePath);
        const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = testingModule.createNestApplication();
        configureApp(app);
        await app.init();
    });

    afterEach(async () => {
        await app?.close();
        app = undefined;
        vi.unstubAllEnvs();
        rmSync(temporaryFolder, { recursive: true, force: true });
    });

    const runningApp = (): INestApplication => {
        if (!app) {
            throw new Error('The application did not start');
        }
        return app;
    };

    it('answers GET /api with the greeting', async () => {
        // When
        const response = await request(runningApp().getHttpServer() as Server).get('/api');

        // Then
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ message: 'Hello API' });
    });

    it('serves the OpenAPI document at GET /api/docs-json', async () => {
        // When
        const response = await request(runningApp().getHttpServer() as Server).get('/api/docs-json');

        // Then
        expect(response.status).toBe(200);
        expect((response.body as { openapi: string }).openapi).toMatch(/^3\./);
    });

    it('reports the version of the api contract in the OpenAPI document', async () => {
        // When
        const response = await request(runningApp().getHttpServer() as Server).get('/api/docs-json');

        // Then
        expect((response.body as { info: { version: string } }).info.version).toBe('1');
    });

    it('creates the database file and its folder', () => {
        // When
        runningApp().get<Database>(DATABASE);

        // Then
        expect(existsSync(path.dirname(databasePath))).toBe(true);
        expect(existsSync(databasePath)).toBe(true);
    });

    it('turns foreign keys on for the connection', () => {
        // better-sqlite3 already builds SQLite with foreign keys on, so this guards
        // the explicit pragma against a build with another default.

        // When
        const database = runningApp().get<Database>(DATABASE);
        const rows = database.all<{ foreign_keys: number }>(sql`PRAGMA foreign_keys`);

        // Then
        expect(rows).toEqual([{ foreign_keys: 1 }]);
    });

    it('uses write-ahead logging for the connection', () => {
        // When
        const database = runningApp().get<Database>(DATABASE);
        const rows = database.all<{ journal_mode: string }>(sql`PRAGMA journal_mode`);

        // Then
        expect(rows).toEqual([{ journal_mode: 'wal' }]);
    });

    it('closes the connection when the application shuts down', async () => {
        // Given
        const currentApp = runningApp();
        const database = currentApp.get<Database>(DATABASE);

        // When
        await currentApp.close();

        // Then
        expect(() => database.all(sql`SELECT 1`)).toThrow(/not open/);
    });
});
