import { type Tree, addProjectConfiguration } from '@nx/devkit';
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
