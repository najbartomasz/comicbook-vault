/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, unicorn/numeric-separators-style */
// Tree API and test setup use any types extensively
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { type Tree, addProjectConfiguration, readProjectConfiguration, readJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { describe, beforeEach, it, expect } from 'vitest';

import { featureGenerator } from './generator';
import type { FeatureGeneratorSchema } from './schema';

describe('feature generator validation', () => {
    let tree: Tree;

    beforeEach(() => {
        tree = createTreeWithEmptyWorkspace();
    });

    it('rejects a web feature without application', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'web',
            layers: ['presentation'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'A web feature must include both "application" and "presentation" layers',
        );
    });

    it('rejects a web feature without presentation', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'web',
            layers: ['application'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'A web feature must include both "application" and "presentation" layers',
        );
    });

    it('rejects an api feature without application', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'api',
            layers: ['infrastructure'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'An api feature must include both "application" and "infrastructure" layers',
        );
    });

    it('rejects an api feature without infrastructure', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'api',
            layers: ['application'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'An api feature must include both "application" and "infrastructure" layers',
        );
    });

    it('rejects presentation on the api side', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'api',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow('Presentation layer cannot be on the api side');
    });

    it('rejects a duplicate feature name', async () => {
        // Create an existing project with the same feature tag
        addProjectConfiguration(tree, 'existing-project', {
            root: 'libs/web/core/existing',
            tags: ['side:web', 'scope:core', 'feature:core-my-feature'],
        });

        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'web',
            layers: ['application', 'presentation'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow('A feature with tag "feature:core-my-feature" already exists');
    });

    it.each([
        ['uppercase letters', 'MyFeature'],
        ['underscores', 'my_feature'],
        ['starting with a hyphen', '-my-feature'],
    ])('rejects a non-kebab-case name with %s', async (_description, invalidName) => {
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: invalidName,
            side: 'web',
            layers: ['application', 'presentation'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow('must be in kebab-case');
    });

    it('rejects a non-kebab-case scope', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'MyScope',
            name: 'my-feature',
            side: 'web',
            layers: ['application', 'presentation'],
        };

        await expect(featureGenerator(tree, options)).rejects.toThrow('must be in kebab-case');
    });
});

// Each test runs Nx's real library generators, which take several seconds
describe('feature generator library creation', { timeout: 30_000 }, () => {
    let tree: Tree;

    beforeEach(() => {
        tree = createTreeWithEmptyWorkspace();
        // Add minimal tsconfig.base.json with paths
        tree.write(
            'tsconfig.base.json',
            JSON.stringify({
                compilerOptions: {
                    paths: {},
                },
            }),
        );
        // Add side overlays that libraries will extend
        tree.write('tsconfig.web.json', JSON.stringify({ extends: './tsconfig.base.json' }));
        tree.write('tsconfig.api.json', JSON.stringify({ extends: './tsconfig.base.json' }));
        tree.write('tsconfig.common.json', JSON.stringify({ extends: './tsconfig.base.json' }));
    });

    it('creates web and api libraries for side=both with all layers', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        };

        await featureGenerator(tree, options);

        // Web library should exist
        const webProject = readProjectConfiguration(tree, 'web-collection-test-feature');
        expect(webProject.root).toBe('libs/web/collection/test-feature');
        expect(webProject.tags).toEqual(['side:web', 'scope:collection', 'feature:collection-test-feature']);

        // Api library should exist
        const apiProject = readProjectConfiguration(tree, 'api-collection-test-feature');
        expect(apiProject.root).toBe('libs/api/collection/test-feature');
        expect(apiProject.tags).toEqual(['side:api', 'scope:collection', 'feature:collection-test-feature']);

        // Check layer folders for web (all 4 layers)
        expect(tree.exists('libs/web/collection/test-feature/src/domain/index.ts')).toBe(true);
        expect(tree.exists('libs/web/collection/test-feature/src/application/index.ts')).toBe(true);
        expect(tree.exists('libs/web/collection/test-feature/src/infrastructure/index.ts')).toBe(true);
        expect(tree.exists('libs/web/collection/test-feature/src/presentation/index.ts')).toBe(true);

        // Check layer folders for api (3 layers, no presentation)
        expect(tree.exists('libs/api/collection/test-feature/src/domain/index.ts')).toBe(true);
        expect(tree.exists('libs/api/collection/test-feature/src/application/index.ts')).toBe(true);
        expect(tree.exists('libs/api/collection/test-feature/src/infrastructure/index.ts')).toBe(true);
        expect(tree.exists('libs/api/collection/test-feature/src/presentation/index.ts')).toBe(false);
        const aliases = readJson<{ compilerOptions: { paths: Record<string, string[]> } }>(tree, 'tsconfig.base.json').compilerOptions.paths;
        expect(aliases['@cbv/api/collection/test-feature/presentation']).toBeUndefined();
        // Only the layer aliases remain: Nx's alias for the deleted src/index.ts must not stay behind
        expect(Object.keys(aliases)).toHaveLength(7);

        // Check that old src/index.ts and src/lib were deleted
        expect(tree.exists('libs/web/collection/test-feature/src/index.ts')).toBe(false);
        expect(tree.exists('libs/web/collection/test-feature/src/lib')).toBe(false);
        expect(tree.exists('libs/api/collection/test-feature/src/index.ts')).toBe(false);
        expect(tree.exists('libs/api/collection/test-feature/src/lib')).toBe(false);

        // Check aliases in tsconfig.base.json (7 total: 4 web + 3 api)
        const tsconfig = readJson(tree, 'tsconfig.base.json');
        expect(tsconfig.compilerOptions.paths['@cbv/web/collection/test-feature/domain']).toEqual([
            './libs/web/collection/test-feature/src/domain/index.ts',
        ]);
        expect(tsconfig.compilerOptions.paths['@cbv/web/collection/test-feature/application']).toEqual([
            './libs/web/collection/test-feature/src/application/index.ts',
        ]);
        expect(tsconfig.compilerOptions.paths['@cbv/web/collection/test-feature/infrastructure']).toEqual([
            './libs/web/collection/test-feature/src/infrastructure/index.ts',
        ]);
        expect(tsconfig.compilerOptions.paths['@cbv/web/collection/test-feature/presentation']).toEqual([
            './libs/web/collection/test-feature/src/presentation/index.ts',
        ]);
        expect(tsconfig.compilerOptions.paths['@cbv/api/collection/test-feature/domain']).toEqual([
            './libs/api/collection/test-feature/src/domain/index.ts',
        ]);
        expect(tsconfig.compilerOptions.paths['@cbv/api/collection/test-feature/application']).toEqual([
            './libs/api/collection/test-feature/src/application/index.ts',
        ]);
        expect(tsconfig.compilerOptions.paths['@cbv/api/collection/test-feature/infrastructure']).toEqual([
            './libs/api/collection/test-feature/src/infrastructure/index.ts',
        ]);
    }, 30000);

    it('sets correct tsconfig extends for each side', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        };

        await featureGenerator(tree, options);

        const webTsconfig = readJson(tree, 'libs/web/collection/test-feature/tsconfig.json');
        expect(webTsconfig.extends).toBe('../../../../tsconfig.web.json');

        const apiTsconfig = readJson(tree, 'libs/api/collection/test-feature/tsconfig.json');
        expect(apiTsconfig.extends).toBe('../../../../tsconfig.api.json');
    });

    it('does not create eslint.config.mjs in generated projects', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        };

        await featureGenerator(tree, options);

        expect(tree.exists('libs/web/collection/test-feature/eslint.config.mjs')).toBe(false);
        expect(tree.exists('libs/api/collection/test-feature/eslint.config.mjs')).toBe(false);
    });

    it('does not set skipLibCheck in web project tsconfig', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'web',
            layers: ['application', 'presentation'],
        };

        await featureGenerator(tree, options);

        const webTsconfig = readJson(tree, 'libs/web/collection/test-feature/tsconfig.json');
        expect(webTsconfig.compilerOptions?.skipLibCheck).toBeUndefined();
    });

    it('does not import unplugin-swc in the api Vitest config', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'api',
            layers: ['application', 'infrastructure'],
        };

        await featureGenerator(tree, options);

        const vitestConfig = tree.read('libs/api/collection/test-feature/vitest.config.mts', 'utf8');
        expect(vitestConfig).not.toContain('unplugin-swc');
    });

    it('gives the api Vitest config the node environment, no globals and spec files only', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'api',
            layers: ['application', 'infrastructure'],
        };

        await featureGenerator(tree, options);

        const vitestConfig = tree.read('libs/api/collection/test-feature/vitest.config.mts', 'utf8');
        expect(vitestConfig).toContain("environment: 'node'");
        expect(vitestConfig).toContain('globals: false');
        expect(vitestConfig).toContain("include: ['src/**/*.spec.ts']");
    });

    it('leaves the root files as they were', async () => {
        // Given copies of the repo's real root files, with the web test packages the libs need
        const repositoryRoot = path.resolve(import.meta.dirname, '../../../../..');
        const copyOfRoot = (name: string): string => readFileSync(path.resolve(repositoryRoot, name), 'utf8');
        const packageJson = JSON.parse(copyOfRoot('package.json'));
        packageJson.devDependencies = {
            ...packageJson.devDependencies,
            '@analogjs/vite-plugin-angular': '2.7.3',
            '@analogjs/vitest-angular': '2.7.3',
            jsdom: '27.1.0',
        };
        const nxJson = JSON.parse(copyOfRoot('nx.json'));
        tree.write('package.json', JSON.stringify(packageJson));
        tree.write('nx.json', JSON.stringify(nxJson));
        tree.write('.gitignore', copyOfRoot('.gitignore'));
        tree.write('.prettierignore', copyOfRoot('.prettierignore'));
        tree.write('eslint.config.mjs', copyOfRoot('eslint.config.mjs'));
        // The empty test workspace formats with oxfmt, which would add itself to package.json
        tree.delete('.oxfmtrc.json');

        // When a feature is generated on both sides
        await featureGenerator(tree, {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        });

        // Then Nx's own root edits are gone
        expect.soft(readJson(tree, 'package.json')).toEqual(packageJson);
        expect.soft(readJson(tree, 'nx.json')).toEqual(nxJson);
        expect.soft(tree.read('.gitignore', 'utf8')).toBe(copyOfRoot('.gitignore'));
        expect.soft(tree.read('.prettierignore', 'utf8')).toBe(copyOfRoot('.prettierignore'));
        expect.soft(tree.read('eslint.config.mjs', 'utf8')).not.toContain('timestamp');
        expect.soft(tree.exists('vitest.config.mts')).toBe(false);
    }, 30000);

    it('adds typecheck target to generated projects', async () => {
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        };

        await featureGenerator(tree, options);

        const webProject = readProjectConfiguration(tree, 'web-collection-test-feature');
        expect(webProject.targets?.['typecheck']).toBeDefined();

        const apiProject = readProjectConfiguration(tree, 'api-collection-test-feature');
        expect(apiProject.targets?.['typecheck']).toBeDefined();
    });
});
