import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

describe('AppModule', () => {
    let app: INestApplication;

    beforeEach(async () => {
        // Given the full application module, set up as main.ts sets it up
        const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = testingModule.createNestApplication();
        configureApp(app);
        await app.init();
    });

    afterEach(async () => {
        await app.close();
    });

    it('answers GET /api with the greeting', async () => {
        // When
        const response = await request(app.getHttpServer() as Server).get('/api');

        // Then
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ message: 'Hello API' });
    });

    it('serves the OpenAPI document at GET /api/docs-json', async () => {
        // When
        const response = await request(app.getHttpServer() as Server).get('/api/docs-json');

        // Then
        expect(response.status).toBe(200);
        expect((response.body as { openapi: string }).openapi).toMatch(/^3\./);
    });
});
