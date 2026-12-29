// Boundary canaries: each case writes one import into a throwaway copy of the fixture workspace,
// lints it with the real shared boundary rules and expects the rules to report it (illegal imports)
// or to stay silent (legal imports).
// Run them alone with: pnpm nx test archkit -- -t canary

import { describe, expect, it } from 'vitest';
import { type CanaryMessage, runCanaries } from './run-canary';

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

// Starting a copy of the workspace, building its project graph and running ESLint once for every case takes a while.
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

const webCollectionB = 'web/collection/b';
const webCoreUi = 'web/core/ui';

// A feature may only import itself and the shared scopes, core and db. Nx tags cannot say "the same feature as me",
// so every feature has its own constraint in eslint/feature-constraints.json.
const featureCases: readonly CanaryCase[] = [
    {
        name: 'a web feature may not import another feature of the same side',
        from: canaryFileIn(webCollection, 'presentation'),
        importText: importOf(aliasOf(webCollectionB, 'presentation')),
        expectRule: nxBoundaryRule,
        expectMessageIncludes: 'A project tagged with "feature:collection-a" can only depend on libs tagged with',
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
    {
        name: 'a test setup file directly under src is reported',
        from: 'libs/web/collection/a/src/test-setup.ts',
        importText: 'export {};',
        expectRule: unknownFileRule,
        expectMessageIncludes: 'File does not match any file pattern and does not belong to any known element',
    },
];

// Where a ban applies, as the boundaries plugin describes it in its messages: the layer, or a side for a
// ban that applies to every layer of it.
const inLayer = (layer: string): string => `elements of type "${layer}"`;
const inSide = (side: string): string => `elements of captured values: side="${side}"`;

// A package is banned by its name; a package with a banned subpath adds it, as in @angular/common/http.
const bannedPackage = (name: string, where: string, subpath?: string): string => {
    const internalPath = subpath === undefined ? '' : ' and module internalPath "' + subpath + '"';
    return 'Dependencies with module source "' + name + '"' + internalPath + ' are not allowed in ' + where;
};
// A layer that may import no package at all gets this message, whatever the package is.
const bannedExternal = (where: string): string => `Dependencies to entities of module with origin "external" are not allowed in ${where}`;
// Every Node.js built-in is banned from a pure layer, with or without the node: prefix.
const bannedNodeModule = (where: string): string => `Dependencies to entities of module with origin "core" are not allowed in ${where}`;

const bannedImportCase = (name: string, from: string, importedModule: string, expectMessageIncludes: string): CanaryCase => ({
    name,
    from,
    importText: importOf(importedModule),
    expectRule: layerRule,
    expectMessageIncludes,
});

// External packages belong to infrastructure. Domain and application import no package at all, and presentation
// imports only Angular, except its HTTP client. Infrastructure is free, but a side keeps its own frameworks and
// common keeps none. The bans are boundaries policies per layer; a case names its layer and the package.
const domainFile = canaryFileIn(webCollection, 'domain');
const presentationFile = canaryFileIn(webCollection, 'presentation');
const apiInfrastructureFile = canaryFileIn(apiCollection, 'infrastructure');
const webInfrastructureFile = canaryFileIn(webCollection, 'infrastructure');
const commonInfrastructureFile = canaryFileIn(commonCollection, 'infrastructure');

const restrictedRouterImportCase = (name: string, importedName: string): CanaryCase => ({
    name,
    from: presentationFile,
    importText: `import { ${importedName} } from '@angular/router';`,
    expectRule: 'no-restricted-imports',
    expectMessageIncludes: 'Presentation may only use RouterLink; pages own navigation',
});

const purityCases: readonly CanaryCase[] = [
    bannedImportCase('domain may not import angular', domainFile, '@angular/core', bannedExternal(inLayer('domain'))),
    bannedImportCase('domain may not import nest', domainFile, '@nestjs/common', bannedPackage('@nestjs/common', inSide('web'))),
    bannedImportCase('domain may not import drizzle', domainFile, 'drizzle-orm', bannedPackage('drizzle-orm', inSide('web'))),
    bannedImportCase(
        'domain may not import the database driver',
        domainFile,
        'better-sqlite3',
        bannedPackage('better-sqlite3', inSide('web')),
    ),
    bannedImportCase('domain may not import zod', domainFile, 'zod', bannedExternal(inLayer('domain'))),
    bannedImportCase('domain may not import rxjs', domainFile, 'rxjs', bannedExternal(inLayer('domain'))),
    bannedImportCase('domain may not import a node built-in', domainFile, 'node:fs', bannedNodeModule(inLayer('domain'))),
    bannedImportCase(
        'api application may not import nest',
        canaryFileIn(apiCollection, 'application'),
        '@nestjs/common',
        bannedExternal(inLayer('application')),
    ),
    bannedImportCase(
        'api application may not import drizzle',
        canaryFileIn(apiCollection, 'application'),
        'drizzle-orm',
        bannedExternal(inLayer('application')),
    ),
    bannedImportCase(
        'api application may not import zod',
        canaryFileIn(apiCollection, 'application'),
        'zod',
        bannedExternal(inLayer('application')),
    ),
    bannedImportCase(
        'api application may not import a node built-in',
        canaryFileIn(apiCollection, 'application'),
        'node:fs',
        bannedNodeModule(inLayer('application')),
    ),
    bannedImportCase(
        'web application may not import angular',
        canaryFileIn(webCollection, 'application'),
        '@angular/core',
        bannedExternal(inLayer('application')),
    ),
    bannedImportCase(
        'web application may not import zod',
        canaryFileIn(webCollection, 'application'),
        'zod',
        bannedExternal(inLayer('application')),
    ),
    bannedImportCase('presentation may not import zod', presentationFile, 'zod', bannedExternal(inLayer('presentation'))),
    bannedImportCase(
        'presentation may not import nest',
        presentationFile,
        '@nestjs/common',
        bannedPackage('@nestjs/common', inSide('web')),
    ),
    bannedImportCase('presentation may not import a node built-in', presentationFile, 'node:fs', bannedNodeModule(inLayer('presentation'))),
    bannedImportCase(
        'a web presentation spec may not import nest',
        'libs/web/collection/a/src/presentation/canary.spec.ts',
        '@nestjs/common',
        bannedPackage('@nestjs/common', inSide('web')),
    ),
    bannedImportCase(
        'an api application spec may not import angular',
        'libs/api/collection/a/src/application/canary.spec.ts',
        '@angular/core',
        bannedPackage('@angular/core', inSide('api')),
    ),
    bannedImportCase(
        'presentation may not import the http client',
        presentationFile,
        '@angular/common/http',
        bannedPackage('@angular/common', inLayer('presentation'), 'http'),
    ),
    bannedImportCase(
        'api infrastructure may not import angular',
        apiInfrastructureFile,
        '@angular/core',
        bannedPackage('@angular/core', inSide('api')),
    ),
    bannedImportCase(
        'web infrastructure may not import nest',
        webInfrastructureFile,
        '@nestjs/common',
        bannedPackage('@nestjs/common', inSide('web')),
    ),
    bannedImportCase(
        'web infrastructure may not import nestjs-zod',
        webInfrastructureFile,
        'nestjs-zod',
        bannedPackage('nestjs-zod', inSide('web')),
    ),
    bannedImportCase(
        'web infrastructure may not import drizzle',
        webInfrastructureFile,
        'drizzle-orm',
        bannedPackage('drizzle-orm', inSide('web')),
    ),
    bannedImportCase(
        'web infrastructure may not import the database driver',
        webInfrastructureFile,
        'better-sqlite3',
        bannedPackage('better-sqlite3', inSide('web')),
    ),
    bannedImportCase(
        'common may not import angular',
        commonInfrastructureFile,
        '@angular/core',
        bannedPackage('@angular/core', inSide('common')),
    ),
    bannedImportCase(
        'common may not import nest',
        commonInfrastructureFile,
        '@nestjs/common',
        bannedPackage('@nestjs/common', inSide('common')),
    ),
    bannedImportCase(
        'common may not import nestjs-zod',
        commonInfrastructureFile,
        'nestjs-zod',
        bannedPackage('nestjs-zod', inSide('common')),
    ),
    bannedImportCase(
        'common may not import drizzle',
        commonInfrastructureFile,
        'drizzle-orm',
        bannedPackage('drizzle-orm', inSide('common')),
    ),
    bannedImportCase(
        'common may not import the database driver',
        commonInfrastructureFile,
        'better-sqlite3',
        bannedPackage('better-sqlite3', inSide('common')),
    ),
    bannedImportCase('common may not import a node built-in', commonInfrastructureFile, 'node:path', bannedNodeModule(inSide('common'))),
    restrictedRouterImportCase('presentation may not import Router', 'Router'),
    restrictedRouterImportCase('presentation may not import ActivatedRoute', 'ActivatedRoute'),
];

// Imports every rule must let through, so the rules are not simply blocking everything.
const legalCases: readonly LegalCanaryCase[] = [
    { name: 'the common contract may import zod', from: commonInfrastructureFile, importText: importOf('zod') },
    { name: 'api infrastructure may import nest', from: apiInfrastructureFile, importText: importOf('@nestjs/common') },
    { name: 'api infrastructure may import a node built-in', from: apiInfrastructureFile, importText: importOf('node:fs') },
    { name: 'web infrastructure may import the http client', from: webInfrastructureFile, importText: importOf('@angular/common/http') },
    { name: 'web presentation may import angular', from: presentationFile, importText: importOf('@angular/core') },
    { name: 'web presentation may import angular material', from: presentationFile, importText: importOf('@angular/material/button') },
    {
        name: 'a spec file in the domain may import the test runner',
        from: 'libs/web/collection/a/src/domain/canary.spec.ts',
        importText: importOf('vitest'),
    },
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
        name: 'web presentation may import the core ui presentation of another feature',
        from: canaryFileIn(webCollection, 'presentation'),
        importText: importOf(aliasOf(webCoreUi, 'presentation')),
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
    { name: 'an app may import a library', from: 'apps/web/src/canary.ts', importText: importOf(aliasOf(webCollection, 'presentation')) },
    {
        name: 'web presentation may import RouterLink',
        from: presentationFile,
        importText: "import { RouterLink } from '@angular/router';",
    },
];

function reportedBy({ expectRule, expectMessageIncludes }: CanaryCase): unknown {
    return expect.objectContaining({ ruleId: expectRule, message: expect.stringContaining(expectMessageIncludes) as unknown });
}

// All cases are linted together in one copy of the workspace, each in its own file, so the slow start happens once.
const allCases = [...harnessControlCases, ...sideCases, ...featureCases, ...layerCases, ...purityCases, ...legalCases];
// Started when the file loads; every test waits for the same run.
const messagesByCase = runCanaries(allCases);

const messagesOf = async (canaryCase: CanaryCase | LegalCanaryCase): Promise<readonly CanaryMessage[]> => {
    const messagesOfEveryCase = await messagesByCase;
    return messagesOfEveryCase.get(canaryCase) ?? [];
};

describe('canary', { timeout: canaryTimeoutInMilliseconds }, () => {
    it.each(harnessControlCases)('control: $name', async (harnessControlCase) => {
        // Given an import the boundary rule reports whatever the constraints are, linted with the shared boundary rules
        // When the messages for it are read
        const messages = await messagesOf(harnessControlCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(harnessControlCase));
    });

    it.each(sideCases)('side: $name', async (sideCase) => {
        // Given an import across sides written into the fixture workspace
        // When the messages for it are read
        const messages = await messagesOf(sideCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(sideCase));
    });

    it.each(featureCases)('feature: $name', async (featureCase) => {
        // Given an import from one feature into another, written into the fixture workspace
        // When the messages for it are read
        const messages = await messagesOf(featureCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(featureCase));
    });

    it.each(layerCases)('layer: $name', async (layerCase) => {
        // Given an import between layers, or a file outside them, written into the fixture workspace
        // When the messages for it are read
        const messages = await messagesOf(layerCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(layerCase));
    });

    it.each(purityCases)('purity: $name', async (purityCase) => {
        // Given an import of a package a pure layer may not use, written into the fixture workspace
        // When the messages for it are read
        const messages = await messagesOf(purityCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(purityCase));
    });

    it.each(legalCases)('legal: $name', async (legalCase) => {
        // Given an import the architecture allows
        // When the messages for it are read
        const messages = await messagesOf(legalCase);

        // Then no boundary rule reports it
        expect(
            messages.filter(({ ruleId }) => ruleId?.startsWith(nxBoundaryRule) === true || ruleId?.startsWith('boundaries/') === true),
        ).toEqual([]);
    });
});
