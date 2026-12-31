/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
// Tree API and test setup use any types extensively
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { type Tree, getProjects, readJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import * as prettier from 'prettier';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadVitestConfig } from '../../testing/load-vitest-config';
import { featureGenerator } from '../feature/generator';
import { layerGenerator } from './generator';

const repositoryFolder = path.resolve(import.meta.dirname, '../../../../..');
const byName = (left: string, right: string): number => left.localeCompare(right, 'en');
const projectNames = (tree: Tree): string[] => Object.keys(Object.fromEntries(getProjects(tree))).toSorted(byName);
const readRepositoryFile = (name: string): string => readFileSync(path.resolve(repositoryFolder, name), 'utf8');

// Each test generates a real feature first, which runs Nx's library generators and takes several seconds
describe('layer generator', { timeout: 30_000 }, () => {
    let tree: Tree;

    beforeEach(async () => {
        tree = createTreeWithEmptyWorkspace();
        // The generators format what they write with the settings of the repository, which decide where the lines break.
        // The empty workspace of Nx has an oxfmt config, which would win over them.
        tree.delete('.oxfmtrc.json');
        tree.write('.prettierrc', readRepositoryFile('.prettierrc'));
        tree.write('tsconfig.base.json', JSON.stringify({ compilerOptions: { paths: {} } }));
        for (const side of ['web', 'api', 'common']) {
            tree.write(`tsconfig.${side}.json`, JSON.stringify({ extends: './tsconfig.base.json' }));
        }
        for (const file of ['apps/web/src/app/app.routes.ts', 'apps/web-e2e/src/accessibility.spec.ts', 'apps/api/src/app/app.module.ts']) {
            tree.write(file, readRepositoryFile(file));
        }

        // Given a web feature and an api feature with only their mandatory layers
        await featureGenerator(tree, { scope: 'collection', name: 'shelf', side: 'web', layers: ['application', 'presentation'] });
        await featureGenerator(tree, { scope: 'collection', name: 'vault', side: 'api', layers: ['application', 'infrastructure'] });
    });

    it('adds a missing optional layer to a web library, with its barrel and alias', async () => {
        // When the missing infrastructure layer of the web library is added
        await layerGenerator(tree, { feature: 'collection-shelf', side: 'web', layer: 'infrastructure' });

        // Then the folder has an empty barrel, and the alias points at it
        expect(tree.read('libs/web/collection/shelf/src/infrastructure/index.ts', 'utf8')).toBe('export {};\n');
        const aliases = readJson(tree, 'tsconfig.base.json').compilerOptions.paths;
        expect(aliases['@cbv/web/collection/shelf/infrastructure']).toEqual(['./libs/web/collection/shelf/src/infrastructure/index.ts']);
    });

    it('adds the domain layer to an api library, with its coverage threshold', async () => {
        // When the missing domain layer of the api library is added
        await layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'domain' });

        // Then the folder and the alias exist, and the library holds the domain folder to 100 percent
        expect(tree.exists('libs/api/collection/vault/src/domain/index.ts')).toBe(true);
        const aliases = readJson(tree, 'tsconfig.base.json').compilerOptions.paths;
        expect(aliases['@cbv/api/collection/vault/domain']).toEqual(['./libs/api/collection/vault/src/domain/index.ts']);
        expect(tree.read('libs/api/collection/vault/vitest.config.mts', 'utf8')).toContain("'src/domain/**': layerThreshold");
    });

    it('keeps the Vitest config of an api library loadable, with one threshold per layer', async () => {
        // When the missing domain layer of the api library is added
        await layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'domain' });

        // Then Vitest can read the config, and it holds the old layers and the new one to 100 percent
        const fullCoverage = { lines: 100, branches: 100, functions: 100, statements: 100 };
        const config = await loadVitestConfig(tree, 'libs/api/collection/vault');
        expect(config.coverage?.thresholds).toEqual({
            'src/application/**': fullCoverage,
            'src/infrastructure/**': fullCoverage,
            'src/domain/**': fullCoverage,
        });
    });

    it('leaves the aliases in tsconfig.base.json formatted', async () => {
        // When a layer is added
        await layerGenerator(tree, { feature: 'collection-shelf', side: 'web', layer: 'domain' });

        // Then Prettier, with the settings of the repository, has nothing to change
        const written = tree.read('tsconfig.base.json', 'utf8') ?? '';
        const settings = JSON.parse(readRepositoryFile('.prettierrc')) as prettier.Options;
        expect(written).toBe(await prettier.format(written, { ...settings, filepath: 'tsconfig.base.json' }));
    });

    it('creates no project, keeps the layers that were there, and leaves the feature constraint alone', async () => {
        // Given
        const projectsBefore = projectNames(tree);
        const constraintBefore = tree.read('eslint/feature-constraints.json', 'utf8');

        // When
        await layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'domain' });

        // Then
        expect(projectNames(tree)).toEqual(projectsBefore);
        expect(tree.exists('libs/api/collection/vault/src/application/index.ts')).toBe(true);
        expect(tree.exists('libs/api/collection/vault/src/infrastructure/index.ts')).toBe(true);
        expect(tree.read('eslint/feature-constraints.json', 'utf8')).toBe(constraintBefore);
    });

    it('rejects a feature that does not exist on that side', async () => {
        // Given the shelf feature, which has no api library, and no feature called album
        // When, Then
        await expect(layerGenerator(tree, { feature: 'collection-shelf', side: 'api', layer: 'domain' })).rejects.toThrow(
            'collection-shelf',
        );
        await expect(layerGenerator(tree, { feature: 'collection-album', side: 'web', layer: 'domain' })).rejects.toThrow(
            'collection-album',
        );
        expect(tree.exists('libs/api/collection/shelf')).toBe(false);
    });

    it('rejects a layer that the library has already', async () => {
        // When, Then
        await expect(layerGenerator(tree, { feature: 'collection-shelf', side: 'web', layer: 'presentation' })).rejects.toThrow(
            'already has',
        );
    });

    it('rejects presentation on the api side', async () => {
        // When, Then
        await expect(layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'presentation' })).rejects.toThrow(
            'Presentation',
        );
        expect(tree.exists('libs/api/collection/vault/src/presentation')).toBe(false);
    });
});
