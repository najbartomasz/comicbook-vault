/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
// Tree API and test setup use any types extensively
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { type Tree, addProjectConfiguration, readProjectConfiguration, readJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { describe, beforeEach, it, expect } from 'vitest';

import { loadVitestConfig } from '../../testing/load-vitest-config';
import { featureGenerator } from './generator';
import type { FeatureGeneratorSchema } from './schema';

describe('feature generator validation', () => {
    let tree: Tree;

    beforeEach(() => {
        tree = createTreeWithEmptyWorkspace();
    });

    it('rejects a web feature without application', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'web',
            layers: ['presentation'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'A web feature must include both "application" and "presentation" layers',
        );
    });

    it('rejects a web feature without presentation', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'web',
            layers: ['application'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'A web feature must include both "application" and "presentation" layers',
        );
    });

    it('rejects an api feature without application', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'api',
            layers: ['infrastructure'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'An api feature must include both "application" and "infrastructure" layers',
        );
    });

    it('rejects an api feature without infrastructure', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'api',
            layers: ['application'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow(
            'An api feature must include both "application" and "infrastructure" layers',
        );
    });

    it('rejects presentation on the api side', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: 'my-feature',
            side: 'api',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow('Presentation layer cannot be on the api side');
    });

    it('rejects a duplicate feature name', async () => {
        // Given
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

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow('A feature with tag "feature:core-my-feature" already exists');
    });

    it.each([
        ['uppercase letters', 'MyFeature'],
        ['underscores', 'my_feature'],
        ['starting with a hyphen', '-my-feature'],
    ])('rejects a non-kebab-case name with %s', async (_description, invalidName) => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'core',
            name: invalidName,
            side: 'web',
            layers: ['application', 'presentation'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow('must be in kebab-case');
    });

    it('rejects a non-kebab-case scope', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'MyScope',
            name: 'my-feature',
            side: 'web',
            layers: ['application', 'presentation'],
        };

        // When, Then
        await expect(featureGenerator(tree, options)).rejects.toThrow('must be in kebab-case');
    });
});

const repositoryFolder = path.resolve(import.meta.dirname, '../../../../..');

const fullCoverage = { lines: 100, branches: 100, functions: 100, statements: 100 };

// The web app the generator edits, as copies of the real files
const routesFile = 'apps/web/src/app/app.routes.ts';
const readRepositoryFile = (name: string): string => readFileSync(path.resolve(repositoryFolder, name), 'utf8');
const appModuleFile = 'apps/api/src/app/app.module.ts';
const accessibilitySpecFile = 'apps/web-e2e/src/accessibility.spec.ts';
// The generated workspace formats what it writes with its own Prettier settings, so files are compared without whitespace
const withoutWhitespace = (text: ReturnType<Tree['read']>): string => (text ?? '').replaceAll(/\s+/g, '');
const countOccurrences = (text: ReturnType<Tree['read']>, pattern: RegExp): number => (text ?? '').split(pattern).length - 1;

const constraintFile = 'eslint/feature-constraints.json';
const constraintOf = (feature: string): object => ({
    sourceTag: `feature:${feature}`,
    onlyDependOnLibsWithTags: [`feature:${feature}`, 'scope:core', 'scope:db'],
});

// An AppModule that imports another module first, whatever it imports already
function generatedAppModuleWithImport(tree: Tree): void {
    const withImport = readRepositoryFile(appModuleFile)
        .replace(/imports:\s*\[/, 'imports: [OtherModule, ')
        .replace(
            "import { Module } from '@nestjs/common';",
            "import { Module } from '@nestjs/common';\nimport { OtherModule } from './other.module';",
        );
    tree.write(appModuleFile, withImport);
}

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
        tree.write(routesFile, readRepositoryFile(routesFile));
        tree.write(accessibilitySpecFile, readRepositoryFile(accessibilitySpecFile));
        tree.write(appModuleFile, readRepositoryFile(appModuleFile));
    });

    it('creates web and api libraries for side=both with all layers', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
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
        const aliases = readJson<{ compilerOptions: { paths: Record<string, string[]> } }>(tree, 'tsconfig.base.json').compilerOptions
            .paths;
        expect(aliases['@cbv/api/collection/test-feature/presentation']).toBeUndefined();
        // Only the layer aliases remain: Nx's alias for the deleted src/index.ts must not stay behind
        expect(Object.keys(aliases)).toHaveLength(8);

        // Check that old src/index.ts and src/lib were deleted
        expect(tree.exists('libs/web/collection/test-feature/src/index.ts')).toBe(false);
        expect(tree.exists('libs/web/collection/test-feature/src/lib')).toBe(false);
        expect(tree.exists('libs/api/collection/test-feature/src/index.ts')).toBe(false);
        expect(tree.exists('libs/api/collection/test-feature/src/lib')).toBe(false);

        // Check aliases in tsconfig.base.json (8 total: 4 web + 3 api + 1 common)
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
    });

    it('creates a common contract library for side=both, with an infrastructure folder only', async () => {
        // Given a feature on both sides
        // When it is generated
        await featureGenerator(tree, {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        });

        // Then the common library exists with the side, scope and feature tags
        const commonProject = readProjectConfiguration(tree, 'common-collection-test-feature');
        expect(commonProject.root).toBe('libs/common/collection/test-feature');
        expect(commonProject.tags).toEqual(['side:common', 'scope:collection', 'feature:collection-test-feature']);
        expect(commonProject.targets?.['typecheck']).toBeDefined();

        // And it has the infrastructure folder, whatever layers were asked for, and no other
        expect(tree.exists('libs/common/collection/test-feature/src/infrastructure/index.ts')).toBe(true);
        expect(tree.children('libs/common/collection/test-feature/src')).toEqual(['infrastructure']);

        // And its one alias points at the infrastructure barrel
        const aliases = readJson<{ compilerOptions: { paths: Record<string, string[]> } }>(tree, 'tsconfig.base.json').compilerOptions
            .paths;
        expect(Object.keys(aliases).filter((alias) => alias.startsWith('@cbv/common/'))).toEqual([
            '@cbv/common/collection/test-feature/infrastructure',
        ]);
        expect(aliases['@cbv/common/collection/test-feature/infrastructure']).toEqual([
            './libs/common/collection/test-feature/src/infrastructure/index.ts',
        ]);
    });

    it('puts a contract stub with a comment and no statements in the common library', async () => {
        // When
        await featureGenerator(tree, {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then
        const contract = tree.read('libs/common/collection/test-feature/src/infrastructure/test-feature.contract.ts', 'utf8');
        expect(contract).toMatch(/^\/\/ /);
        expect(contract).toContain('export {};');
        expect(contract).not.toContain('import');
    });

    it('extends the common overlay and runs the common tests in the node environment', async () => {
        // When
        await featureGenerator(tree, {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then
        const commonTsconfig = readJson(tree, 'libs/common/collection/test-feature/tsconfig.json');
        expect(commonTsconfig.extends).toBe('../../../../tsconfig.common.json');
        expect(commonTsconfig.compilerOptions?.module).toBeUndefined();
        const vitestConfig = tree.read('libs/common/collection/test-feature/vitest.config.mts', 'utf8');
        expect(vitestConfig).toContain("environment: 'node'");
        expect(vitestConfig).toContain('globals: false');
        expect(vitestConfig).toContain("include: ['src/**/*.spec.ts']");
        expect(tree.exists('libs/common/collection/test-feature/eslint.config.mjs')).toBe(false);
    });

    it.each([
        ['web' as const, ['application', 'presentation'] as const],
        ['api' as const, ['application', 'infrastructure'] as const],
    ])('creates no common library for a one-sided feature on the %s side', async (side, layers) => {
        // When
        await featureGenerator(tree, { scope: 'collection', name: 'test-feature', side, layers: [...layers] });

        // Then
        expect(tree.exists('libs/common')).toBe(false);
        const aliases = readJson<{ compilerOptions: { paths: Record<string, string[]> } }>(tree, 'tsconfig.base.json').compilerOptions
            .paths;
        expect(Object.keys(aliases).filter((alias) => alias.startsWith('@cbv/common/'))).toEqual([]);
    });

    it('sets correct tsconfig extends for each side', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['domain', 'application', 'infrastructure', 'presentation'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
        const webTsconfig = readJson(tree, 'libs/web/collection/test-feature/tsconfig.json');
        expect(webTsconfig.extends).toBe('../../../../tsconfig.web.json');

        const apiTsconfig = readJson(tree, 'libs/api/collection/test-feature/tsconfig.json');
        expect(apiTsconfig.extends).toBe('../../../../tsconfig.api.json');
    });

    it('does not create eslint.config.mjs in generated projects', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
        expect(tree.exists('libs/web/collection/test-feature/eslint.config.mjs')).toBe(false);
        expect(tree.exists('libs/api/collection/test-feature/eslint.config.mjs')).toBe(false);
    });

    it('does not set skipLibCheck in web project tsconfig', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'web',
            layers: ['application', 'presentation'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
        const webTsconfig = readJson(tree, 'libs/web/collection/test-feature/tsconfig.json');
        expect(webTsconfig.compilerOptions?.skipLibCheck).toBeUndefined();
    });

    it('does not import unplugin-swc in the api Vitest config', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'api',
            layers: ['application', 'infrastructure'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
        const vitestConfig = tree.read('libs/api/collection/test-feature/vitest.config.mts', 'utf8');
        expect(vitestConfig).not.toContain('unplugin-swc');
    });

    it('gives the api Vitest config the node environment, no globals and spec files only', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'api',
            layers: ['application', 'infrastructure'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
        const vitestConfig = tree.read('libs/api/collection/test-feature/vitest.config.mts', 'utf8');
        expect(vitestConfig).toContain("environment: 'node'");
        expect(vitestConfig).toContain('globals: false');
        expect(vitestConfig).toContain("include: ['src/**/*.spec.ts']");
    });

    it('leaves the root files as they were', async () => {
        // Given copies of the repo's real root files
        const repositoryRoot = path.resolve(import.meta.dirname, '../../../../..');
        const copyOfRoot = (name: string): string => readFileSync(path.resolve(repositoryRoot, name), 'utf8');
        const packageJson = JSON.parse(copyOfRoot('package.json'));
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
        // The test workspace reformats this file, so only Nx's own addition is checked
        expect.soft(tree.read('eslint.config.mjs', 'utf8')).not.toContain('timestamp');
        expect.soft(tree.exists('vitest.config.mts')).toBe(false);
    });

    describe('the coverage thresholds', () => {
        it('requires 100 percent in each layer folder of an api library, with files no test imports counted as uncovered', async () => {
            // Given a feature on the api side with three layers
            // When it is generated
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'api',
                layers: ['domain', 'application', 'infrastructure'],
            });

            // Then its Vitest config counts every source file, leaves out barrels, specs and helpers, and has one threshold per layer
            const config = await loadVitestConfig(tree, 'libs/api/collection/test-feature');
            expect(config.coverage).toEqual({
                provider: 'v8',
                reportsDirectory: expect.stringContaining('coverage') as unknown,
                reporter: ['text-summary', ['lcov', { projectRoot: '../../../..' }]],
                include: ['src/**/*.ts'],
                exclude: ['src/testing/**', 'src/*/index.ts', '**/*.spec.ts'],
                thresholds: {
                    'src/domain/**': fullCoverage,
                    'src/application/**': fullCoverage,
                    'src/infrastructure/**': fullCoverage,
                },
            });
            // And a library without code passes, and coverage is switched on by the test target, not the config
            expect(config.passWithNoTests).toBe(true);
            expect(config.coverage?.enabled).toBeUndefined();
        });

        it('gives the common library the infrastructure threshold only, and the api library none for presentation', async () => {
            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'both',
                layers: ['domain', 'application', 'infrastructure', 'presentation'],
            });

            // Then
            const commonConfig = await loadVitestConfig(tree, 'libs/common/collection/test-feature');
            expect(Object.keys(commonConfig.coverage?.thresholds ?? {})).toEqual(['src/infrastructure/**']);
            expect(commonConfig.coverage?.thresholds?.['src/infrastructure/**']).toEqual(fullCoverage);
            expect(commonConfig.coverage?.include).toEqual(['src/**/*.ts']);
            expect(commonConfig.passWithNoTests).toBe(true);
            const apiConfig = await loadVitestConfig(tree, 'libs/api/collection/test-feature');
            expect(Object.keys(apiConfig.coverage?.thresholds ?? {})).toEqual([
                'src/domain/**',
                'src/application/**',
                'src/infrastructure/**',
            ]);
        });

        it('switches coverage on in the test target of the api and common libraries', async () => {
            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'both',
                layers: ['application', 'infrastructure', 'presentation'],
            });

            // Then
            expect(readProjectConfiguration(tree, 'api-collection-test-feature').targets?.['test']).toEqual({
                options: { args: '--coverage' },
            });
            expect(readProjectConfiguration(tree, 'common-collection-test-feature').targets?.['test']).toEqual({
                options: { args: '--coverage' },
            });
        });
    });

    describe('the feature constraint', () => {
        it('appends one entry for the feature, which may depend on itself and the core and db scopes', async () => {
            // Given the constraint file with the entries of two existing features
            tree.write(constraintFile, JSON.stringify([constraintOf('core-ui'), constraintOf('db-schema')]));

            // When a feature is generated on both sides
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'both',
                layers: ['application', 'infrastructure', 'presentation'],
            });

            // Then its one entry is in, sorted among the others, although it has three libraries
            expect(readJson(tree, constraintFile)).toEqual([
                constraintOf('collection-test-feature'),
                constraintOf('core-ui'),
                constraintOf('db-schema'),
            ]);
        });

        it('keeps one entry when the file already has the entry of the feature', async () => {
            // Given
            tree.write(constraintFile, JSON.stringify([constraintOf('collection-test-feature')]));

            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'web',
                layers: ['application', 'presentation'],
            });

            // Then
            expect(readJson(tree, constraintFile)).toEqual([constraintOf('collection-test-feature')]);
        });

        it('creates the file when there is none', async () => {
            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'api',
                layers: ['application', 'infrastructure'],
            });

            // Then
            expect(readJson(tree, constraintFile)).toEqual([constraintOf('collection-test-feature')]);
        });

        it('adds nothing when the generator rejects the feature', async () => {
            // Given
            tree.write(constraintFile, JSON.stringify([constraintOf('core-ui')]));

            // When, Then
            await expect(
                featureGenerator(tree, { scope: 'collection', name: 'test-feature', side: 'web', layers: ['presentation'] }),
            ).rejects.toThrow();

            expect(readJson(tree, constraintFile)).toEqual([constraintOf('core-ui')]);
        });
    });

    describe('the web page and its lazy route', () => {
        const pageFile = 'apps/web/src/app/pages/collection-test-feature.page.ts';
        const routeOfFeature = /path:\s*'test-feature'/g;
        const lazyImportOfPage = /loadComponent:\s*\(\)\s*=>\s*import\('\.\/pages\/collection-test-feature\.page'\)/g;

        it('creates a standalone OnPush page with no logic, a default export, and a comment that names the ADR about pages', async () => {
            // Given a feature with web presentation
            // When it is generated
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'web',
                layers: ['application', 'presentation'],
            });

            // Then the page exists and is a default-exported component with an empty class body
            expect(tree.exists(pageFile)).toBe(true);
            const page = tree.read(pageFile, 'utf8');
            expect(page).toMatch(/export default class CollectionTestFeaturePage\s*\{\s*\}/);
            expect(page).toContain('@Component(');
            expect(page).toContain('changeDetection: ChangeDetectionStrategy.OnPush');
            // And it says which decision keeps it free of logic
            expect(page).toMatch(/^\/\/ .*ADR-0011/m);
        });

        it('inserts one lazy route to the page and keeps the routes that were there', async () => {
            // Given the real app.routes.ts, with its home route
            const routesBefore = tree.read(routesFile, 'utf8');
            expect(countOccurrences(routesBefore, /path:\s*''/g)).toBe(1);

            // When a feature with web presentation is generated
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'web',
                layers: ['application', 'presentation'],
            });

            // Then the new route is in once, and the home route is still there
            const routesAfter = tree.read(routesFile, 'utf8');
            expect(countOccurrences(routesAfter, routeOfFeature)).toBe(1);
            expect(countOccurrences(routesAfter, lazyImportOfPage)).toBe(1);
            expect(countOccurrences(routesAfter, /path:\s*''/g)).toBe(1);
            expect(routesAfter).toContain("import('./pages/home.page')");
        });

        it('adds the path of the page to the pages that the accessibility test scans', async () => {
            // Given the real accessibility spec, which scans the home page
            // When a feature with web presentation is generated
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'web',
                layers: ['application', 'presentation'],
            });

            // Then it scans the new page as well as the home page
            expect(tree.read(accessibilitySpecFile, 'utf8')).toMatch(/const pagePaths = \['\/', '\/test-feature'\];/);
        });

        it('refuses a web feature when the accessibility test has no list of pages', async () => {
            // Given an accessibility spec without the list
            tree.write(accessibilitySpecFile, "import { test } from '@playwright/test';\n");

            // When, Then
            await expect(
                featureGenerator(tree, {
                    scope: 'collection',
                    name: 'test-feature',
                    side: 'web',
                    layers: ['application', 'presentation'],
                }),
            ).rejects.toThrow(accessibilitySpecFile);
        });

        it('refuses a web feature when there is no accessibility spec', async () => {
            // Given
            tree.delete(accessibilitySpecFile);

            // When, Then
            await expect(
                featureGenerator(tree, {
                    scope: 'collection',
                    name: 'test-feature',
                    side: 'web',
                    layers: ['application', 'presentation'],
                }),
            ).rejects.toThrow(accessibilitySpecFile);
        });

        it('creates the page and the route for a feature on both sides', async () => {
            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'both',
                layers: ['application', 'infrastructure', 'presentation'],
            });

            // Then
            expect(tree.exists(pageFile)).toBe(true);
            expect(countOccurrences(tree.read(routesFile, 'utf8'), routeOfFeature)).toBe(1);
        });

        it('creates no page and leaves the routes alone for a feature on the api side', async () => {
            // Given
            const routesBefore = tree.read(routesFile, 'utf8');

            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'api',
                layers: ['application', 'infrastructure'],
            });

            // Then
            expect(tree.exists(pageFile)).toBe(false);
            expect(withoutWhitespace(tree.read(routesFile, 'utf8'))).toBe(withoutWhitespace(routesBefore));
        });

        it('does not add the route twice when the generator runs again, because the feature already exists', async () => {
            // Given a feature that is already generated
            const options: FeatureGeneratorSchema = {
                scope: 'collection',
                name: 'test-feature',
                side: 'web',
                layers: ['application', 'presentation'],
            };
            await featureGenerator(tree, options);

            // When it is generated again, Then the generator rejects it and the route is still in once
            await expect(featureGenerator(tree, options)).rejects.toThrow('already exists');
            expect(countOccurrences(tree.read(routesFile, 'utf8'), routeOfFeature)).toBe(1);
        });

        it('fails loudly when app.routes.ts has no appRoutes array', async () => {
            // Given a routes file whose routes are not an array literal
            tree.write(routesFile, "import type { Routes } from '@angular/router';\n\nexport const appRoutes: Routes = buildRoutes();\n");

            // When, Then
            await expect(
                featureGenerator(tree, { scope: 'collection', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] }),
            ).rejects.toThrow('appRoutes');
        });

        it('fails loudly when there is no app.routes.ts', async () => {
            // Given a workspace without the web app
            tree.delete(routesFile);

            // When, Then
            await expect(
                featureGenerator(tree, { scope: 'collection', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] }),
            ).rejects.toThrow(routesFile);
        });
    });

    describe('the api module and its registration in AppModule', () => {
        const moduleFolder = 'libs/api/collection/test-feature/src/infrastructure';
        const moduleFile = `${moduleFolder}/test-feature.module.ts`;
        const aliasOfInfrastructure = '@cbv/api/collection/test-feature/infrastructure';
        const apiOptions: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'api',
            layers: ['application', 'infrastructure'],
        };

        it('creates an empty Nest module, exports it from the infrastructure barrel, and a spec that compiles it', async () => {
            // Given a feature with api infrastructure
            // When it is generated
            await featureGenerator(tree, apiOptions);

            // Then the module exists and is an empty @Module({}) class named after the feature
            expect(tree.exists(moduleFile)).toBe(true);
            expect(tree.read(moduleFile, 'utf8')).toMatch(/@Module\(\{\}\)\s*export class TestFeatureModule\s*\{\s*\}/);
            // And the barrel exports it
            expect(tree.read(`${moduleFolder}/index.ts`, 'utf8')).toContain("export * from './test-feature.module'");
            // And a spec next to it compiles a testing module that imports the class
            expect(tree.exists(`${moduleFolder}/test-feature.module.spec.ts`)).toBe(true);
            const spec = tree.read(`${moduleFolder}/test-feature.module.spec.ts`, 'utf8');
            expect(spec).toContain('Test.createTestingModule');
            expect(spec).toContain('TestFeatureModule');
        });

        it('labels the blocks of the module spec with Given, When and Then', async () => {
            // Given a feature with api infrastructure
            // When it is generated
            await featureGenerator(tree, apiOptions);

            // Then its module spec has each label once, in order
            const spec = tree.read(`${moduleFolder}/test-feature.module.spec.ts`, 'utf8') ?? '';
            expect(spec.match(/\/\/ (?:Given|When|Then)\b/g)).toEqual(['// Given', '// When', '// Then']);
        });

        it('imports the module in AppModule once, with its import statement, and keeps what was there', async () => {
            // Given the real AppModule, whatever features it registers already, with its controller and providers
            const appModuleBefore = tree.read(appModuleFile, 'utf8');
            const importsBefore = /imports:\s*\[([^\]]*)\]/.exec(appModuleBefore ?? '')?.[1] ?? '';

            // When a feature with api infrastructure is generated
            await featureGenerator(tree, apiOptions);

            // Then AppModule imports the feature module, once, from the infrastructure alias
            const appModuleAfter = tree.read(appModuleFile, 'utf8');
            expect(countOccurrences(appModuleAfter, /imports:\s*\[[^\]]*\bTestFeatureModule\b[^\]]*\]/g)).toBe(1);
            expect(appModuleAfter).toContain(`import { TestFeatureModule } from '${aliasOfInfrastructure}';`);
            // And the modules that were imported before still are, in the same order
            expect(withoutWhitespace(appModuleAfter)).toContain(withoutWhitespace(importsBefore));
            // And the controller and the providers are still there
            expect(appModuleAfter).toContain('controllers: [HealthController]');
            expect(appModuleAfter).toContain('useClass: ZodValidationPipe');
        });

        it('appends to the imports that are already there', async () => {
            // Given an AppModule that already imports a module
            generatedAppModuleWithImport(tree);

            // When a feature with api infrastructure is generated
            await featureGenerator(tree, apiOptions);

            // Then both modules are imported
            expect(tree.read(appModuleFile, 'utf8')).toMatch(/imports:\s*\[[^\]]*OtherModule[^\]]*TestFeatureModule[^\]]*\]/);
        });

        it('registers the module of a feature on both sides', async () => {
            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'both',
                layers: ['application', 'infrastructure', 'presentation'],
            });

            // Then
            expect(tree.exists(moduleFile)).toBe(true);
            expect(countOccurrences(tree.read(appModuleFile, 'utf8'), /TestFeatureModule\s*\]/g)).toBe(1);
        });

        it('creates no module and leaves AppModule alone for a feature on the web side', async () => {
            // When
            await featureGenerator(tree, {
                scope: 'collection',
                name: 'test-feature',
                side: 'web',
                layers: ['application', 'presentation'],
            });

            // Then
            // The file is formatted on the way out, so it is checked for the module, not byte for byte
            expect(tree.exists(moduleFile)).toBe(false);
            expect(tree.read(appModuleFile, 'utf8')).not.toContain('TestFeatureModule');
        });
    });

    it('adds typecheck target to generated projects', async () => {
        // Given
        const options: FeatureGeneratorSchema = {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        };

        // When
        await featureGenerator(tree, options);

        // Then
        const webProject = readProjectConfiguration(tree, 'web-collection-test-feature');
        expect(webProject.targets?.['typecheck']).toBeDefined();

        const apiProject = readProjectConfiguration(tree, 'api-collection-test-feature');
        expect(apiProject.targets?.['typecheck']).toBeDefined();
    });
});

// The real tsconfig files decide which options Nx keeps in a generated tsconfig and which it drops
describe('feature generator in a workspace with the real tsconfig files', { timeout: 30_000 }, () => {
    let tree: Tree;
    const repositoryRoot = path.resolve(import.meta.dirname, '../../../../..');
    const copyOfRoot = (name: string): string => readFileSync(path.resolve(repositoryRoot, name), 'utf8');

    beforeEach(() => {
        tree = createTreeWithEmptyWorkspace();
        tree.write('tsconfig.base.json', copyOfRoot('tsconfig.base.json'));
        tree.write('tsconfig.web.json', copyOfRoot('tsconfig.web.json'));
        tree.write('tsconfig.api.json', copyOfRoot('tsconfig.api.json'));
        tree.write(routesFile, copyOfRoot(routesFile));
        tree.write(accessibilitySpecFile, copyOfRoot(accessibilitySpecFile));
        tree.write(appModuleFile, copyOfRoot(appModuleFile));
    });

    it('makes every library extend an overlay that exists in the repository', async () => {
        // Given a feature on both sides, which has a web, an api and a common library
        // When it is generated
        await featureGenerator(tree, {
            scope: 'collection',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then the overlay that each library extends is a file of the repository, not only of the test workspace
        const overlayOf = (side: string): string => {
            const projectRoot = `libs/${side}/collection/test-feature`;
            return path.posix.join(projectRoot, readJson<{ extends: string }>(tree, `${projectRoot}/tsconfig.json`).extends);
        };
        const overlays = ['web', 'api', 'common'].map((side) => overlayOf(side));
        const missingOverlays = overlays.filter((overlay) => !existsSync(path.resolve(repositoryRoot, overlay)));
        expect(missingOverlays).toEqual([]);
    });

    it('gives a web library the cbv selector prefix', async () => {
        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then
        expect(readJson(tree, 'libs/web/core/test-feature/project.json').prefix).toBe('cbv');
    });

    it('gives a web tsconfig the compiler options of the hand-made web library', async () => {
        // Given
        const handMade = JSON.parse(copyOfRoot('libs/web/core/ui/tsconfig.json'));

        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then
        const webTsconfig = readJson(tree, 'libs/web/core/test-feature/tsconfig.json');
        expect(webTsconfig.compilerOptions).toEqual(handMade.compilerOptions);
        expect(webTsconfig.angularCompilerOptions).toEqual(handMade.angularCompilerOptions);
    });

    // Angular's unit-test builder fails on a project with no specs, and a fresh library has none, so it has no test
    // targets until its first spec, as libs/web/core/ui. Whoever adds that spec adds the targets with the thresholds.
    it('gives a web library no test or test-build target, but keeps its typecheck and spec tsconfig', async () => {
        // Given a web feature, whose library has only barrels
        // When it is generated
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then it has no target that would fail with "No tests found"
        const project = readProjectConfiguration(tree, 'web-core-test-feature');
        expect(project.targets?.['test']).toBeUndefined();
        expect(project.targets?.['test-build']).toBeUndefined();
        // And it keeps the typecheck target, and the spec tsconfig that the lint and the first spec need
        expect(project.targets?.['typecheck']).toBeDefined();
        expect(tree.exists('libs/web/core/test-feature/tsconfig.spec.json')).toBe(true);
    });

    it('gives each library the tsconfig.lib.json of the hand-made libraries, which typechecks', async () => {
        // Given
        const handMadeWeb = JSON.parse(copyOfRoot('libs/web/core/ui/tsconfig.lib.json'));
        const handMadeApi = JSON.parse(copyOfRoot('libs/api/db/schema/tsconfig.lib.json'));

        // When
        await featureGenerator(tree, {
            scope: 'core',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then
        expect(readJson(tree, 'libs/web/core/test-feature/tsconfig.lib.json')).toEqual(handMadeWeb);
        expect(readJson(tree, 'libs/api/core/test-feature/tsconfig.lib.json')).toEqual(handMadeApi);
    });

    it('gives the api and common libraries the spec tsconfig of the hand-made api library, without the Vitest globals', async () => {
        // Given the spec tsconfig of the hand-made api library
        const handMade = JSON.parse(copyOfRoot('libs/api/db/schema/tsconfig.spec.json'));

        // When a feature is generated on both sides
        await featureGenerator(tree, {
            scope: 'core',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then both Node.js libraries have the same one, so a spec that forgets an import fails the typecheck
        expect.soft(readJson(tree, 'libs/api/core/test-feature/tsconfig.spec.json')).toEqual(handMade);
        expect.soft(readJson(tree, 'libs/common/core/test-feature/tsconfig.spec.json')).toEqual(handMade);
    });

    it('leaves no README.md of Nx in a generated library', async () => {
        // Given a feature on both sides, which has a web, an api and a common library
        // When it is generated
        await featureGenerator(tree, {
            scope: 'core',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then none of the three has a README.md
        const readmeFiles = ['web', 'api', 'common'].map((side) => `libs/${side}/core/test-feature/README.md`);
        expect(readmeFiles.filter((readmeFile) => tree.exists(readmeFile))).toEqual([]);
    });

    it('keeps src/testing out of the library tsconfig of every generated library, so helpers never reach a build', async () => {
        // When
        await featureGenerator(tree, {
            scope: 'core',
            name: 'test-feature',
            side: 'both',
            layers: ['application', 'infrastructure', 'presentation'],
        });

        // Then
        for (const root of ['libs/web/core/test-feature', 'libs/api/core/test-feature', 'libs/common/core/test-feature']) {
            expect(readJson(tree, `${root}/tsconfig.lib.json`).exclude).toContain('src/testing/**');
        }
    });

    it('references the spec tsconfig from the web tsconfig, as the app does, so that lint finds the specs', async () => {
        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then
        const webTsconfig = readJson(tree, 'libs/web/core/test-feature/tsconfig.json');
        expect(webTsconfig.references).toEqual([{ path: './tsconfig.lib.json' }, { path: './tsconfig.spec.json' }]);
    });

    it('gives a web library a spec tsconfig like the app and no Vite test files', async () => {
        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then
        expect(readJson(tree, 'libs/web/core/test-feature/tsconfig.spec.json')).toEqual({
            extends: './tsconfig.json',
            include: ['src/**/*.ts'],
        });
        expect(tree.exists('libs/web/core/test-feature/vite.config.mts')).toBe(false);
        expect(tree.exists('libs/web/core/test-feature/src/test-setup.ts')).toBe(false);
    });

    it('adds no module override to an api tsconfig', async () => {
        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'api', layers: ['application', 'infrastructure'] });

        // Then
        const apiTsconfig = readJson(tree, 'libs/api/core/test-feature/tsconfig.json');
        expect(apiTsconfig.compilerOptions?.module).toBeUndefined();
    });

    it('keeps the aliases that already exist in tsconfig.base.json', async () => {
        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then
        const aliases = readJson<{ compilerOptions: { paths: Record<string, string[]> } }>(tree, 'tsconfig.base.json').compilerOptions
            .paths;
        expect(aliases['@cbv/archkit']).toEqual(['./tools/archkit/src/index.ts']);
        expect(aliases['@cbv/web/core/test-feature/presentation']).toEqual(['./libs/web/core/test-feature/src/presentation/index.ts']);
    });

    it('creates only the web library for side=web', async () => {
        // When
        await featureGenerator(tree, { scope: 'core', name: 'test-feature', side: 'web', layers: ['application', 'presentation'] });

        // Then
        expect(tree.exists('libs/web/core/test-feature/project.json')).toBe(true);
        expect(tree.exists('libs/api/core/test-feature')).toBe(false);
    });

    it('creates only the api library, with its layers and aliases, for side=api', async () => {
        // When
        await featureGenerator(tree, {
            scope: 'core',
            name: 'test-feature',
            side: 'api',
            layers: ['domain', 'application', 'infrastructure'],
        });

        // Then
        expect(readProjectConfiguration(tree, 'api-core-test-feature').tags).toEqual([
            'side:api',
            'scope:core',
            'feature:core-test-feature',
        ]);
        expect(tree.exists('libs/web/core/test-feature')).toBe(false);
        const aliases = readJson<{ compilerOptions: { paths: Record<string, string[]> } }>(tree, 'tsconfig.base.json').compilerOptions
            .paths;
        expect(Object.keys(aliases).filter((alias) => alias.startsWith('@cbv/api/core/test-feature/'))).toEqual([
            '@cbv/api/core/test-feature/domain',
            '@cbv/api/core/test-feature/application',
            '@cbv/api/core/test-feature/infrastructure',
        ]);
    });
});
