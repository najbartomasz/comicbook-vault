import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CONFIG, loadConfig } from './config';
import { databaseProviders } from './database.providers';

@Module({
    imports: [],
    controllers: [AppController],
    providers: [
        AppService,
        { provide: APP_PIPE, useClass: ZodValidationPipe },
        { provide: CONFIG, useFactory: () => loadConfig(process.env) },
        ...databaseProviders,
    ],
})
export class AppModule {}
