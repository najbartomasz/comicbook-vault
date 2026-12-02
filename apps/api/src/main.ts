import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { startApp } from './app/start-app';

void NestFactory.create(AppModule)
    .then(startApp)
    .catch(() => {
        // Nest has already logged the reason, so only the exit code is left to set
        process.exitCode = 1;
    });
