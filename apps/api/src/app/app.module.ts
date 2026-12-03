import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { CONFIG, loadConfig } from './config';
import { databaseProviders } from './database.providers';
import { HealthController } from './health.controller';

@Module({
    imports: [],
    controllers: [HealthController],
    providers: [
        { provide: APP_PIPE, useClass: ZodValidationPipe },
        { provide: CONFIG, useFactory: () => loadConfig(process.env) },
        ...databaseProviders,
    ],
})
export class AppModule {}
