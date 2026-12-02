import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

export const globalPrefix = 'api';

// The version of the api contract that clients rely on, raised on purpose when the api changes in a way that breaks them.
export const apiVersion = '1';

export function configureApp(app: INestApplication): void {
    app.setGlobalPrefix(globalPrefix);
    app.enableShutdownHooks();

    const config = new DocumentBuilder().setTitle('comicbook-vault').setVersion(apiVersion).build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${globalPrefix}/docs`, app, cleanupOpenApiDoc(document));
}
