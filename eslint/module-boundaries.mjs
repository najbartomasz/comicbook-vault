// The module boundary rules. The root eslint.config.mjs and the canary harness in tools/archkit both
// import this file, so the rules the canaries test are the rules the workspace lints with.
//
// Two tools split the work. Nx tags constrain imports between projects: the side, the scope and the
// feature. eslint-plugin-boundaries constrains imports between layer folders, wherever they are: across
// libraries through an alias and inside one library through a relative import, which Nx cannot see.

import path from 'node:path';
import boundaries from 'eslint-plugin-boundaries';

const codeFiles = ['**/*.{ts,mts,cts,js,mjs,cjs}'];

// Nx tags constrain imports between projects. An app may import anything; a side may import itself
// and the common side, and the common side only itself.
const depConstraints = [
    { sourceTag: 'side:web', onlyDependOnLibsWithTags: ['side:web', 'side:common'] },
    { sourceTag: 'side:api', onlyDependOnLibsWithTags: ['side:api', 'side:common'] },
    { sourceTag: 'side:common', onlyDependOnLibsWithTags: ['side:common'] },
    { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['*'] },
];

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

/**
 * The boundary rules for a workspace. The root path is where the libs/ folder and tsconfig.base.json
 * are: the rules cannot assume the working directory, because Nx lints each project from its own folder.
 */
export const createBoundaryConfig = ({ rootPath }) => [
    {
        files: codeFiles,
        plugins: { boundaries },
        settings: {
            'boundaries/root-path': rootPath,
            'boundaries/include': ['libs/*/*/*/src/**'],
            // The Vitest setup file Nx puts directly under src/ in a web lib belongs to no layer.
            'boundaries/ignore': ['libs/*/*/*/src/test-setup.ts'],
            'boundaries/elements': layers.map((type) => ({ type, pattern: `libs/*/*/*/src/${type}`, capture })),
            'import/resolver': { typescript: { project: path.join(rootPath, 'tsconfig.base.json') } },
        },
        rules: {
            '@nx/enforce-module-boundaries': ['error', { depConstraints }],
            'boundaries/dependencies': ['error', { default: 'disallow', policies: layerPolicies }],
            'boundaries/no-unknown-files': 'error',
        },
    },
];

export const boundaryConfig = createBoundaryConfig({ rootPath: path.resolve(import.meta.dirname, '..') });
