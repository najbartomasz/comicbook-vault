import { Global, Module } from '@nestjs/common';
import { DATABASE } from '@cbv/api/db/schema/infrastructure';
import { ConfigModule } from './config.module';
import { databaseProviders } from './database.providers';

// Global, so that the module of a feature gets the database without importing anything from the app.
@Global()
@Module({
    imports: [ConfigModule],
    providers: databaseProviders,
    exports: [DATABASE],
})
export class DatabaseModule {}
