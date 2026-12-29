// The module boundary rules. The root eslint.config.mjs and the canary harness in tools/archkit both
// import this file, so the rules the canaries test are the rules the workspace lints with.
//
// Two tools split the work. Nx tags constrain imports between projects: the side, the scope and the
// feature. eslint-plugin-boundaries constrains imports between layer folders, wherever they are: across
// libraries through an alias and inside one library through a relative import, which Nx cannot see.

import path from 'node:path';
import boundaries from 'eslint-plugin-boundaries';
import featureConstraints from './feature-constraints.json' with { type: 'json' };

const codeFiles = ['**/*.{ts,mts,cts,js,mjs,cjs}'];

// Nx tags constrain imports between projects. An app may import anything; a side may import itself
// and the common side, and the common side only itself. A feature may import itself and the shared scopes;
// feature-constraints.json has one entry per feature, which the feature generator appends.
const dependencyConstraints = [
    { sourceTag: 'side:web', onlyDependOnLibsWithTags: ['side:web', 'side:common'] },
    { sourceTag: 'side:api', onlyDependOnLibsWithTags: ['side:api', 'side:common'] },
    { sourceTag: 'side:common', onlyDependOnLibsWithTags: ['side:common'] },
    { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['*'] },
];
const dependencyConstraintsWith = (constraintsOfFeatures) => [...dependencyConstraints, ...constraintsOfFeatures];

const layers = ['domain', 'application', 'infrastructure', 'presentation'];
const capture = ['side', 'scope', 'feature'];

// Crossing into another layer is only legal through that layer's index.ts, its public API.
const publicApi = 'index.ts';
const layerPolicy = (fromType, toTypes, extraSelector = {}) => ({
    from: { element: { type: fromType } },
    allow: { to: { element: { type: toTypes, fileInternalPath: publicApi, ...extraSelector } } },
});

// What each layer may import. Imports inside one layer folder are always legal.
const layerPolicies = [
    layerPolicy('domain', 'domain'),
    layerPolicy('application', 'domain'),
    layerPolicy('infrastructure', ['domain', 'application', 'infrastructure']),
    layerPolicy('presentation', ['application', 'presentation']),
    // Presentation's one way into a domain folder: the shared core types, such as branded ids.
    layerPolicy('presentation', 'domain', { captured: { side: 'common', scope: 'core', feature: 'types' } }),
];

// A file is a spec if it ends in .spec.ts, and specs may import any package that their side allows.
const specFiles = { pattern: '**/*.spec.ts', category: 'test' };

// What packages and Node.js modules each layer may use. Domain and application import none; presentation
// imports only Angular, except the HTTP client which belongs to infrastructure. Infrastructure and specs are
// free within their side: common keeps no framework, and web and api each keep their own.
const purityPolicies = [
    // Allow everything first, then ban what should not be allowed. The last matching policy wins.
    { allow: { to: { module: { origin: ['external', 'core'] } } } },

    // Domain and application import no external package and no Node.js built-in.
    { from: { element: { type: 'domain' } }, disallow: { to: { module: { origin: ['external', 'core'] } } } },
    { from: { element: { type: 'application' } }, disallow: { to: { module: { origin: ['external', 'core'] } } } },

    // Presentation imports only Angular, no other package and no Node.js built-in. The HTTP client belongs to infrastructure.
    { from: { element: { type: 'presentation' } }, disallow: { to: { module: { origin: ['external', 'core'] } } } },
    { from: { element: { type: 'presentation' } }, allow: { to: { module: { source: '@angular/*' } } } },
    {
        from: { element: { type: 'presentation' } },
        disallow: { to: { module: { source: '@angular/common', internalPath: ['http', 'http/**'] } } },
    },

    // Spec files may import any package for test utilities, within the side bans below.
    { from: { file: { categories: 'test' } }, allow: { to: { module: { origin: ['external', 'core'] } } } },

    // Side bans, for every layer and for specs, so they come last: api keeps no Angular, web keeps no Nest or
    // database, and common keeps no framework, no database and no Node.js built-in.
    { from: { element: { captured: { side: 'api' } } }, disallow: { to: { module: { source: '@angular/*' } } } },
    { from: { element: { captured: { side: 'web' } } }, disallow: { to: { module: { source: '@nestjs/*' } } } },
    { from: { element: { captured: { side: 'web' } } }, disallow: { to: { module: { source: 'nestjs-zod' } } } },
    { from: { element: { captured: { side: 'web' } } }, disallow: { to: { module: { source: 'drizzle-orm' } } } },
    {
        from: { element: { captured: { side: 'web' } } },
        disallow: { to: { module: { source: 'better-sqlite3' } } },
    },
    { from: { element: { captured: { side: 'common' } } }, disallow: { to: { module: { source: '@angular/*' } } } },
    { from: { element: { captured: { side: 'common' } } }, disallow: { to: { module: { source: '@nestjs/*' } } } },
    { from: { element: { captured: { side: 'common' } } }, disallow: { to: { module: { source: 'nestjs-zod' } } } },
    { from: { element: { captured: { side: 'common' } } }, disallow: { to: { module: { source: 'drizzle-orm' } } } },
    { from: { element: { captured: { side: 'common' } } }, disallow: { to: { module: { source: 'better-sqlite3' } } } },
    { from: { element: { captured: { side: 'common' } } }, disallow: { to: { module: { origin: 'core' } } } },
];

// The boundary rules for a workspace. The root path is where the libs/ folder and tsconfig.base.json
// are: the rules cannot assume the working directory, because Nx lints each project from its own folder.
// The feature constraints are the entries of the workspace's feature-constraints.json.
export const createBoundaryConfig = ({ rootPath, featureConstraints: constraintsOfFeatures }) => [
    {
        files: codeFiles,
        plugins: { boundaries },
        settings: {
            'boundaries/root-path': rootPath,
            'boundaries/include': ['libs/*/*/*/src/**'],
            'boundaries/elements': layers.map((type) => ({ type, pattern: `libs/*/*/*/src/${type}`, capture })),
            'boundaries/files': [specFiles],
            'import/resolver': { typescript: { project: path.join(rootPath, 'tsconfig.base.json') } },
        },
        rules: {
            '@nx/enforce-module-boundaries': ['error', { depConstraints: dependencyConstraintsWith(constraintsOfFeatures) }],
            'boundaries/dependencies': [
                'error',
                { default: 'disallow', checkAllOrigins: true, policies: [...layerPolicies, ...purityPolicies] },
            ],
            'boundaries/no-unknown-files': 'error',
        },
    },
    {
        files: ['libs/web/*/*/src/presentation/**/*.ts'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: '@angular/router',
                            allowImportNames: ['RouterLink'],
                            message: 'Presentation may only use RouterLink; pages own navigation.',
                        },
                    ],
                },
            ],
        },
    },
];

export const boundaryConfig = createBoundaryConfig({ rootPath: path.resolve(import.meta.dirname, '..'), featureConstraints });
