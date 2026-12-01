import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import packageJson from '../../../../package.json' with { type: 'json' };

export const globalPrefix = 'api';

export function configureApp(app: INestApplication): void {
    app.setGlobalPrefix(globalPrefix);
    app.enableShutdownHooks();

    const config = new DocumentBuilder().setTitle('comicbook-vault').setVersion(packageJson.version).build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${globalPrefix}/docs`, app, cleanupOpenApiDoc(document));
}
