// What the generator does when Nx's library generators write less than usual, or other settings than usual.
// The stand-ins only register the project and write the tsconfig.json that a test gives them.

import { addProjectConfiguration, readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFeatureLibrary } from './generator';

const nxWrites = vi.hoisted(() => ({ tsconfig: undefined as object | undefined }));

const writeSparseLibrary = vi.hoisted(() => (tree: Tree, { name, directory }: { name: string; directory: string }): Promise<void> => {
    addProjectConfiguration(tree, name, { root: directory });
    if (nxWrites.tsconfig !== undefined) {
        writeJson(tree, `${directory}/tsconfig.json`, nxWrites.tsconfig);
    }
    return Promise.resolve();
});

vi.mock('@nx/js', () => ({ libraryGenerator: writeSparseLibrary }));
vi.mock('@nx/angular/generators', () => ({ libraryGenerator: writeSparseLibrary }));

describe('createFeatureLibrary when Nx writes a sparse library', () => {
    let tree: Tree;

    beforeEach(() => {
        nxWrites.tsconfig = undefined;
        tree = createTreeWithEmptyWorkspace();
        writeJson(tree, 'tsconfig.base.json', {});
    });

    it('copes with no scaffold, no tsconfig.json and no aliases', async () => {
        // When
        await createFeatureLibrary(tree, 'collection', 'a', 'web', []);

        // Then
        expect(tree.exists('libs/web/collection/a/tsconfig.json')).toBe(false);
        expect(tree.exists('libs/web/collection/a/tsconfig.lib.json')).toBe(true);
        expect(readJson(tree, 'tsconfig.base.json')).toEqual({ compilerOptions: { paths: {} } });
    });

    it('copes with no Vitest config', async () => {
        // When
        await createFeatureLibrary(tree, 'collection', 'a', 'api', []);

        // Then
        expect(tree.read('libs/api/collection/a/vitest.config.mts', 'utf8')).toBe('');
    });

    it.each([
        ['no compiler options', {}, undefined],
        ['only the module option', { compilerOptions: { module: 'commonjs' } }, undefined],
        ['other options too', { compilerOptions: { module: 'commonjs', strict: true } }, { strict: true }],
    ])('keeps only what an api tsconfig.json needs when Nx writes %s', async (_description, written, expected) => {
        // Given
        nxWrites.tsconfig = written;

        // When
        await createFeatureLibrary(tree, 'collection', 'a', 'api', []);

        // Then
        expect(readJson<{ compilerOptions?: object }>(tree, 'libs/api/collection/a/tsconfig.json').compilerOptions).toEqual(expected);
    });
});
