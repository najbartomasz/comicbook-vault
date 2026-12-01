import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { CONFIG, type Config } from './app/config';
import { configureApp, globalPrefix } from './app/configure-app';

interface ReadySignal {
    emitReadySignal(server: unknown): boolean;
}

// Nx ships no usable types for this module, and webpack must not bundle it
async function importReadySignal(specifier: string): Promise<ReadySignal> {
    return (await import(/* webpackIgnore: true */ specifier)) as ReadySignal;
}

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    configureApp(app);
    const { host, port } = app.get<Config>(CONFIG);
    await app.listen(port, host);
    // Set when Nx waits for this server to be ready
    if (process.env['NX_READY_SIGNAL_SOCKET']) {
        const readySignal = await importReadySignal('@nx/js/ready-signal');
        readySignal.emitReadySignal(app.getHttpServer());
    }
    Logger.log(`Application is running on: http://${host}:${String(port)}/${globalPrefix}`);
}

void bootstrap();
