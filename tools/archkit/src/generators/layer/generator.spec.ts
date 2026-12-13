/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
// Tree API and test setup use any types extensively
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { type Tree, getProjects, readJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { beforeEach, describe, expect, it } from 'vitest';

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
        tree.write('tsconfig.base.json', JSON.stringify({ compilerOptions: { paths: {} } }));
        for (const side of ['web', 'api', 'common']) {
            tree.write(`tsconfig.${side}.json`, JSON.stringify({ extends: './tsconfig.base.json' }));
        }
        for (const file of ['apps/web/src/app/app.routes.ts', 'apps/api/src/app/app.module.ts']) {
            tree.write(file, readRepositoryFile(file));
        }

        // Given a web feature and an api feature with only their mandatory layers
        await featureGenerator(tree, { scope: 'collection', name: 'shelf', side: 'web', layers: ['application', 'presentation'] });
        await featureGenerator(tree, { scope: 'collection', name: 'vault', side: 'api', layers: ['application', 'infrastructure'] });
    });

    it('adds a missing optional layer to a web library, with its barrel and alias', () => {
        // When the missing infrastructure layer of the web library is added
        layerGenerator(tree, { feature: 'collection-shelf', side: 'web', layer: 'infrastructure' });

        // Then the folder has an empty barrel, and the alias points at it
        expect(tree.read('libs/web/collection/shelf/src/infrastructure/index.ts', 'utf8')).toBe('export {};\n');
        const aliases = readJson(tree, 'tsconfig.base.json').compilerOptions.paths;
        expect(aliases['@cbv/web/collection/shelf/infrastructure']).toEqual(['./libs/web/collection/shelf/src/infrastructure/index.ts']);
    });

    it('adds the domain layer to an api library, with its coverage threshold', () => {
        // When the missing domain layer of the api library is added
        layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'domain' });

        // Then the folder and the alias exist, and the library holds the domain folder to 100 percent
        expect(tree.exists('libs/api/collection/vault/src/domain/index.ts')).toBe(true);
        const aliases = readJson(tree, 'tsconfig.base.json').compilerOptions.paths;
        expect(aliases['@cbv/api/collection/vault/domain']).toEqual(['./libs/api/collection/vault/src/domain/index.ts']);
        expect(tree.read('libs/api/collection/vault/vitest.config.mts', 'utf8')).toContain("'src/domain/**': layerThreshold");
    });

    it('creates no project, keeps the layers that were there, and leaves the feature constraint alone', () => {
        const projectsBefore = projectNames(tree);
        const constraintBefore = tree.read('eslint/feature-constraints.json', 'utf8');

        layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'domain' });

        expect(projectNames(tree)).toEqual(projectsBefore);
        expect(tree.exists('libs/api/collection/vault/src/application/index.ts')).toBe(true);
        expect(tree.exists('libs/api/collection/vault/src/infrastructure/index.ts')).toBe(true);
        expect(tree.read('eslint/feature-constraints.json', 'utf8')).toBe(constraintBefore);
    });

    it('rejects a feature that does not exist on that side', () => {
        // The shelf feature has no api library, and nothing called album exists at all
        expect(() => {
            layerGenerator(tree, { feature: 'collection-shelf', side: 'api', layer: 'domain' });
        }).toThrow('collection-shelf');
        expect(() => {
            layerGenerator(tree, { feature: 'collection-album', side: 'web', layer: 'domain' });
        }).toThrow('collection-album');
        expect(tree.exists('libs/api/collection/shelf')).toBe(false);
    });

    it('rejects a layer that the library has already', () => {
        expect(() => {
            layerGenerator(tree, { feature: 'collection-shelf', side: 'web', layer: 'presentation' });
        }).toThrow('already has');
    });

    it('rejects presentation on the api side', () => {
        expect(() => {
            layerGenerator(tree, { feature: 'collection-vault', side: 'api', layer: 'presentation' });
        }).toThrow('Presentation');
        expect(tree.exists('libs/api/collection/vault/src/presentation')).toBe(false);
    });
});
