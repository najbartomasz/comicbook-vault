import { Logger, type INestApplication } from '@nestjs/common';
import { CONFIG, type Config } from './config';
import { configureApp, globalPrefix } from './configure-app';

export async function startApp(app: INestApplication): Promise<void> {
    configureApp(app);
    const { host, port } = app.get<Config>(CONFIG);
    await app.listen(port, host);
    // Stryker disable next-line all: the log line is for people to read, not behaviour
    Logger.log(`Application is running on: http://${host}:${String(port)}/${globalPrefix}`);
}
