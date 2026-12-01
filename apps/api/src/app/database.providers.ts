import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { Inject, Injectable, type OnApplicationShutdown, type Provider } from '@nestjs/common';
import { DATABASE, schema } from '@cbv/api/db/schema/infrastructure';
import BetterSqlite3 from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { CONFIG, type Config } from './config';

// The raw connection stays private to this file, so only the lifecycle can close it.
const SQLITE = Symbol('SQLITE');

@Injectable()
export class DatabaseLifecycle implements OnApplicationShutdown {
    constructor(@Inject(SQLITE) private readonly sqlite: BetterSqlite3.Database) {}

    onApplicationShutdown(): void {
        this.sqlite.close();
    }
}

export const databaseProviders: Provider[] = [
    {
        provide: SQLITE,
        inject: [CONFIG],
        useFactory: (config: Config): BetterSqlite3.Database => {
            mkdirSync(path.dirname(config.dbPath), { recursive: true });
            const sqlite = new BetterSqlite3(config.dbPath);
            // better-sqlite3 builds SQLite with foreign keys on; the pragma keeps that explicit.
            sqlite.pragma('foreign_keys = ON');
            sqlite.pragma('journal_mode = WAL');
            return sqlite;
        },
    },
    {
        provide: DATABASE,
        inject: [SQLITE],
        useFactory: (sqlite: BetterSqlite3.Database) => drizzle(sqlite, { schema }),
    },
    DatabaseLifecycle,
];
