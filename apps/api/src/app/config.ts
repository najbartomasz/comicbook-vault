import path from 'node:path';
import { z } from 'zod';

export const CONFIG = Symbol('CONFIG');

const absolutePath = z
    .string()
    .min(1)
    .transform((value) => path.resolve(process.cwd(), value));

const environmentSchema = z.object({
    CBV_HOST: z.string().min(1).default('127.0.0.1'),
    CBV_PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    CBV_DB_PATH: absolutePath.prefault('data/vault.db'),
    CBV_COVERS_DIR: absolutePath.prefault('data/covers'),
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
    const { CBV_HOST, CBV_PORT, CBV_DB_PATH, CBV_COVERS_DIR } = result.data;
    return { host: CBV_HOST, port: CBV_PORT, dbPath: CBV_DB_PATH, coversDir: CBV_COVERS_DIR };
}
