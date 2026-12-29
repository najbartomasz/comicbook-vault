import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Tree } from '@nx/devkit';

const repositoryFolder = path.resolve(import.meta.dirname, '../../../..');

// What a generated vitest.config.mts sets up, as Vitest sees it. The config is a real file that is
// imported, so the test checks what Vitest would read and not how the file is written.
export interface VitestConfigTest {
    passWithNoTests?: boolean;
    coverage?: { enabled?: boolean; provider?: string; include?: string[]; exclude?: string[]; thresholds?: Record<string, unknown> };
}

export async function loadVitestConfig(tree: Tree, projectRoot: string): Promise<VitestConfigTest> {
    // The folder is inside the repository so that the config finds vitest in node_modules
    const parentFolder = path.join(repositoryFolder, 'tmp');
    await mkdir(parentFolder, { recursive: true });
    const folder = await mkdtemp(path.join(parentFolder, 'vitest-config-'));
    try {
        const configPath = path.join(folder, 'vitest.config.mts');
        await writeFile(configPath, tree.read(path.posix.join(projectRoot, 'vitest.config.mts'), 'utf8') ?? '');
        const { default: exported } = (await import(pathToFileURL(configPath).href)) as { default: unknown };
        const config = typeof exported === 'function' ? (exported as () => unknown)() : exported;
        return (config as { test: VitestConfigTest }).test;
    } finally {
        await rm(folder, { recursive: true, force: true });
    }
}
