import path from 'node:path';
import { z } from 'zod';

export const CONFIG = Symbol('CONFIG');

const absolutePath = z
    .string()
    .min(1)
    .transform((value) => path.resolve(process.cwd(), value));

const environmentSchema = z.object({
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    DB_PATH: absolutePath.prefault('data/vault.db'),
    COVERS_DIR: absolutePath.prefault('data/covers'),
});

export interface Config {
    readonly host: string;
    readonly port: number;
    readonly dbPath: string;
    readonly coversDir: string;
}

export function loadConfig(environment: NodeJS.ProcessEnv): Config {
    const result = environmentSchema.safeParse(environment);
    if (!result.success) {
        throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
    }
    const { HOST, PORT, DB_PATH, COVERS_DIR } = result.data;
    return { host: HOST, port: PORT, dbPath: DB_PATH, coversDir: COVERS_DIR };
}
