import type { INestApplication } from '@nestjs/common';

export const globalPrefix = 'api';

export function configureApp(app: INestApplication): void {
    app.setGlobalPrefix(globalPrefix);
    app.enableShutdownHooks();
}
