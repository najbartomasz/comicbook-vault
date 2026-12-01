import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { startApp } from './app/start-app';

void NestFactory.create(AppModule).then(startApp);
