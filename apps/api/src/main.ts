import type { Server } from 'node:http';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { CONFIG, type Config } from './app/config';
import { configureApp, globalPrefix } from './app/configure-app';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    configureApp(app);
    const { host, port } = app.get<Config>(CONFIG);
    await app.listen(port, host);
    // Set when Nx waits for this server to be ready
    if (process.env['NX_READY_SIGNAL_SOCKET']) {
        const { emitReadySignal } = await import('@nx/js/ready-signal');
        emitReadySignal(app.getHttpServer() as Server);
    }
    Logger.log(`Application is running on: http://${host}:${String(port)}/${globalPrefix}`);
}

void bootstrap();
