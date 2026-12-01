import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './app.module';
import { startApp } from './start-app';

const findFreePort = async (): Promise<number> =>
    new Promise((resolve, reject) => {
        const server = createServer();
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            const port = typeof address === 'object' && address ? address.port : 0;
            server.close(() => {
                resolve(port);
            });
        });
    });

describe('startApp', () => {
    let app: INestApplication | undefined;
    let temporaryFolder: string;
    let port: number;

    beforeEach(async () => {
        // Given an application module that will listen on a free local port,
        // with its database in a temporary folder
        temporaryFolder = mkdtempSync(path.join(tmpdir(), 'cbv-start-'));
        port = await findFreePort();
        vi.stubEnv('CBV_DB_PATH', path.join(temporaryFolder, 'vault.db'));
        vi.stubEnv('CBV_HOST', '127.0.0.1');
        vi.stubEnv('CBV_PORT', String(port));
        const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = testingModule.createNestApplication();
    });

    afterEach(async () => {
        await app?.close();
        app = undefined;
        vi.unstubAllEnvs();
        rmSync(temporaryFolder, { recursive: true, force: true });
    });

    const pendingApp = (): INestApplication => {
        if (!app) {
            throw new Error('The application was not created');
        }
        return app;
    };

    it('serves the api on the configured host and port', async () => {
        // When
        await startApp(pendingApp());

        // Then
        const response = await request(`http://127.0.0.1:${String(port)}`).get('/api');
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ message: 'Hello API' });
    });
});
