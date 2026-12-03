// Boundary canaries: each case writes one import into a throwaway copy of the fixture workspace,
// lints it with the real shared boundary rules and expects the rules to report it (illegal imports)
// or to stay silent (legal imports).
// Run them alone with: pnpm nx test archkit -- -t canary

import { describe, expect, it } from 'vitest';
import { runCanary } from './run-canary';

interface CanaryCase {
    readonly name: string;
    // The file the import is written into, relative to the fixture workspace root.
    readonly from: string;
    readonly importText: string;
    readonly expectRule: string;
    readonly expectMessageIncludes: string;
}

interface LegalCanaryCase {
    readonly name: string;
    readonly from: string;
    readonly importText: string;
}

// Starting a copy of the workspace, building its project graph and running ESLint takes a while.
const canaryTimeoutInMilliseconds = 60_000;

const nxBoundaryRule = '@nx/enforce-module-boundaries';

// Where a canary file goes and how its library is imported. A library is its path below libs/.
const canaryFileIn = (library: string, layer: string): string => `libs/${library}/src/${layer}/canary.ts`;
const aliasOf = (library: string, layer: string): string => `@cbv/${library}/${layer}`;
const importOf = (alias: string): string => `import '${alias}';`;

const webCollection = 'web/collection/a';
const apiCollection = 'api/collection/a';
const commonCollection = 'common/collection/a';
const apiDatabaseSchema = 'api/db/schema';
const commonCoreTypes = 'common/core/types';

const sideViolation = (side: string): string => `A project tagged with "side:${side}" can only depend on libs tagged with`;

// Imports the Nx tag rule reports whatever the constraints are. They keep the other canaries honest: a
// crashed harness or a broken fixture would otherwise make a canary look as if it had caught nothing.
const harnessControlCases: readonly CanaryCase[] = [
    {
        name: 'a relative import across libraries is reported, so the harness returns real lint errors',
        from: canaryFileIn(webCollection, 'application'),
        importText: importOf('../../../../../api/collection/a/src/application/index'),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: 'Projects cannot be imported by a relative or absolute path',
    },
    {
        name: 'a library importing its own alias is reported, so the alias of the api library resolves to a project',
        from: canaryFileIn(apiCollection, 'application'),
        importText: importOf(aliasOf(apiCollection, 'application')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: 'Projects should use relative imports to import from other files within the same project',
    },
    {
        name: 'a library importing its own alias is reported, so the alias of the shared core types resolves to a project',
        from: canaryFileIn(commonCoreTypes, 'domain'),
        importText: importOf(aliasOf(commonCoreTypes, 'domain')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: 'Projects should use relative imports to import from other files within the same project',
    },
];

// A side may only import its own libraries and the common ones; common may only import common.
const sideCases: readonly CanaryCase[] = [
    {
        name: 'a web library may not import an api library',
        from: canaryFileIn(webCollection, 'application'),
        importText: importOf(aliasOf(apiCollection, 'application')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: sideViolation('web'),
    },
    {
        name: 'an api library may not import a web library',
        from: canaryFileIn(apiCollection, 'application'),
        importText: importOf(aliasOf(webCollection, 'application')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: sideViolation('api'),
    },
    {
        name: 'a common library may not import a web library',
        from: canaryFileIn(commonCollection, 'infrastructure'),
        importText: importOf(aliasOf(webCollection, 'application')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: sideViolation('common'),
    },
    {
        name: 'a common library may not import an api library',
        from: canaryFileIn(commonCollection, 'infrastructure'),
        importText: importOf(aliasOf(apiCollection, 'application')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: sideViolation('common'),
    },
];

// A layer folder, as the boundaries plugin describes it in its messages: its layer and the side, scope and
// feature captured from the library's path.
const layerElement = (library: string, layer: string): string => {
    const [side, scope, feature] = library.split('/', 3);
    return `elements of type "${layer}" and captured values: side="${String(side)}", scope="${String(scope)}", feature="${String(feature)}"`;
};
const noLayerPolicy = (fromLibrary: string, fromLayer: string, toLibrary: string, toLayer: string): string =>
    `There is no policy allowing dependencies from ${layerElement(fromLibrary, fromLayer)} to ${layerElement(toLibrary, toLayer)}`;

const layerRule = 'boundaries/dependencies';
const unknownFileRule = 'boundaries/no-unknown-files';

// Inside one library a layer may only import the layers below it, and only through their index.ts. The
// imports are relative, so the Nx tag rule cannot see them.
const relativeLayerCase = (name: string, fromLayer: string, toLayer: string, importedPath = `../${toLayer}`): CanaryCase => ({
    name,
    from: canaryFileIn(webCollection, fromLayer),
    importText: importOf(importedPath),
    expectRule: layerRule,
    expectMessageIncludes: noLayerPolicy(webCollection, fromLayer, webCollection, toLayer),
});

// Layers between libraries are reached through aliases, and only through the layer's index.ts.
const layerCases: readonly CanaryCase[] = [
    relativeLayerCase('domain may not import application', 'domain', 'application'),
    relativeLayerCase('application may not import infrastructure', 'application', 'infrastructure'),
    relativeLayerCase('presentation may not import infrastructure', 'presentation', 'infrastructure'),
    relativeLayerCase('presentation may not import its own domain', 'presentation', 'domain'),
    relativeLayerCase('infrastructure may not import presentation', 'infrastructure', 'presentation'),
    {
        name: 'api application may not import the database schema infrastructure',
        from: canaryFileIn(apiCollection, 'application'),
        importText: importOf(aliasOf(apiDatabaseSchema, 'infrastructure')),
        expectRule: layerRule,
        expectMessageIncludes: noLayerPolicy(apiCollection, 'application', apiDatabaseSchema, 'infrastructure'),
    },
    {
        name: 'web presentation may not import common infrastructure',
        from: canaryFileIn(webCollection, 'presentation'),
        importText: importOf(aliasOf(commonCollection, 'infrastructure')),
        expectRule: layerRule,
        expectMessageIncludes: noLayerPolicy(webCollection, 'presentation', commonCollection, 'infrastructure'),
    },
    relativeLayerCase(
        'web presentation may not skip the index.ts of the application layer',
        'presentation',
        'application',
        '../application/x',
    ),
    {
        name: 'api infrastructure may not skip the index.ts of the common infrastructure layer',
        from: canaryFileIn(apiCollection, 'infrastructure'),
        importText: importOf(`${aliasOf(commonCollection, 'infrastructure')}/x`),
        expectRule: layerRule,
        expectMessageIncludes: noLayerPolicy(apiCollection, 'infrastructure', commonCollection, 'infrastructure'),
    },
    {
        name: 'a file outside every layer folder is reported',
        from: 'libs/web/collection/a/src/utils/x.ts',
        importText: 'export {};',
        expectRule: unknownFileRule,
        expectMessageIncludes: 'File does not match any file pattern and does not belong to any known element',
    },
];

// Imports every rule must let through, so the rules are not simply blocking everything.
const legalCases: readonly LegalCanaryCase[] = [
    {
        name: 'an api library may import a common library',
        from: canaryFileIn(apiCollection, 'infrastructure'),
        importText: importOf(aliasOf(commonCollection, 'infrastructure')),
    },
    {
        name: 'an api library may import the database schema library',
        from: canaryFileIn(apiCollection, 'infrastructure'),
        importText: importOf(aliasOf(apiDatabaseSchema, 'infrastructure')),
    },
    {
        name: 'web presentation may import its application layer through the relative index.ts',
        from: canaryFileIn(webCollection, 'presentation'),
        importText: importOf('../application'),
    },
    ...['domain', 'application', 'infrastructure', 'presentation'].map((layer): LegalCanaryCase => ({
        name: `web ${layer} may import the shared core types domain`,
        from: canaryFileIn(webCollection, layer),
        importText: importOf(aliasOf(commonCoreTypes, 'domain')),
    })),
    {
        name: 'the Vitest setup file sits outside every layer folder without being reported',
        from: 'libs/web/collection/a/src/test-setup.ts',
        importText: 'export {};',
    },
];

function reportedBy({ expectRule, expectMessageIncludes }: CanaryCase): unknown {
    return expect.objectContaining({ ruleId: expectRule, message: expect.stringContaining(expectMessageIncludes) as unknown });
}

// Every case works in its own copy of the workspace, so they can run side by side.
describe.concurrent('canary', { timeout: canaryTimeoutInMilliseconds }, () => {
    it.each(harnessControlCases)('control: $name', async (harnessControlCase) => {
        // Given an import the boundary rule reports whatever the constraints are
        // When the shared boundary rules lint it
        const messages = await runCanary(harnessControlCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(harnessControlCase));
    });

    it.each(sideCases)('side: $name', async (sideCase) => {
        // Given an import across sides written into the fixture workspace
        // When the shared boundary rules lint it
        const messages = await runCanary(sideCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(sideCase));
    });

    it.each(layerCases)('layer: $name', async (layerCase) => {
        // Given an import between layers, or a file outside them, written into the fixture workspace
        // When the shared boundary rules lint it
        const messages = await runCanary(layerCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(layerCase));
    });

    it.each(legalCases)('legal: $name', async (legalCase) => {
        // Given an import the architecture allows
        // When the shared boundary rules lint it
        const messages = await runCanary(legalCase);

        // Then no boundary rule reports it
        expect(
            messages.filter(({ ruleId }) => ruleId?.startsWith(nxBoundaryRule) === true || ruleId?.startsWith('boundaries/') === true),
        ).toEqual([]);
    });
});
