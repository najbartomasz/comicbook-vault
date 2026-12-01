import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import type * as schema from './schema';

export const DATABASE = Symbol('DATABASE');

export type Database = BetterSQLite3Database<typeof schema>;
