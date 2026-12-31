// The consistency test: the rules about libraries that no linter sees. Each rule is tried on a small
// workspace description first, so it is known to catch what it claims; then the checks run on the real
// workspace, where they guard every library that has been or will be added.

import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { describeWorkspace, findInconsistencies, type LibraryDescription, type WorkspaceDescription } from './consistency';

const repositoryRoot = path.resolve(import.meta.dirname, '../../..');

// The libraries of a workspace are its folders libs/<side>/<scope>/<feature>; their tags follow from that.
const tagsOf = (root: string): string[] => {
    const [side, scope, feature] = root.replace('libs/', '').split('/', 3);
    return [`side:${String(side)}`, `scope:${String(scope)}`, `feature:${String(scope)}-${String(feature)}`];
};
const libraryAt = (root: string, sourceFolders: readonly string[], tags: readonly string[] = tagsOf(root)): LibraryDescription => ({
    root,
    tags,
    sourceFolders,
});

// The folders that are layers: everything under src/ except the test helpers.
const layersOf = ({ sourceFolders }: LibraryDescription): string[] => sourceFolders.filter((folder) => folder !== 'testing');
const aliasOf = ({ root }: LibraryDescription, layer: string): string => `@cbv/${root.replace('libs/', '')}/${layer}`;
const indexOf = ({ root }: LibraryDescription, layer: string): string => `${root}/src/${layer}/index.ts`;

// A workspace in which everything is as it should be, built from its libraries: each layer has its alias
// and its index.ts, and each feature has its constraint. A test changes one thing in it.
const workspaceOf = (libraries: LibraryDescription[], changes: Partial<WorkspaceDescription> = {}): WorkspaceDescription => ({
    libraries,
    aliases: {
        '@cbv/archkit': ['./tools/archkit/src/index.ts'],
        ...Object.fromEntries(
            libraries.flatMap((library) => layersOf(library).map((layer) => [aliasOf(library, layer), [`./${indexOf(library, layer)}`]])),
        ),
    },
    featureConstraints: libraries
        .flatMap(({ tags }) => tags.filter((tag) => tag.startsWith('feature:')))
        .map((sourceTag) => ({ sourceTag })),
    existingFiles: new Set([
        'tools/archkit/src/index.ts',
        ...libraries.flatMap((library) => layersOf(library).map((layer) => indexOf(library, layer))),
    ]),
    ...changes,
});

const webFeature = libraryAt('libs/web/collection/a', ['domain', 'application', 'infrastructure', 'presentation', 'testing']);
const apiFeature = libraryAt('libs/api/collection/a', ['domain', 'application', 'infrastructure']);
const commonContract = libraryAt('libs/common/collection/a', ['infrastructure']);
const commonCoreTypes = libraryAt('libs/common/core/types', ['domain']);
const consistentLibraries = [webFeature, apiFeature, commonContract, commonCoreTypes];

const replacing = (library: LibraryDescription, replacement: LibraryDescription): LibraryDescription[] =>
    consistentLibraries.map((candidate) => (candidate === library ? replacement : candidate));

describe('findInconsistencies', () => {
    it('reports nothing for a workspace in which everything is consistent', () => {
        // Given a workspace with all four kinds of library, each with its aliases and its constraint
        // When it is checked
        const problems = findInconsistencies(workspaceOf(consistentLibraries));

        // Then there is nothing to report
        expect(problems).toEqual([]);
    });

    it('reports a feature tag that has no entry in the feature constraints', () => {
        // Given
        const featureConstraints = [{ sourceTag: 'feature:collection-a' }];

        // When
        const problems = findInconsistencies(workspaceOf(consistentLibraries, { featureConstraints }));

        // Then
        expect(problems).toEqual(['feature:core-types has no entry in eslint/feature-constraints.json']);
    });

    it('reports several features without a constraint in alphabetical order', () => {
        // Given two features in reverse order and no constraints
        const libraries = [libraryAt('libs/web/collection/b', ['domain']), libraryAt('libs/web/collection/a', ['domain'])];

        // When
        const problems = findInconsistencies(workspaceOf(libraries, { featureConstraints: [] }));

        // Then
        expect(problems).toEqual([
            'feature:collection-a has no entry in eslint/feature-constraints.json',
            'feature:collection-b has no entry in eslint/feature-constraints.json',
        ]);
    });

    it.each([
        ['has no side tag', ['scope:collection', 'feature:collection-a'], 'must have exactly one "side:" tag, found 0'],
        [
            'has two side tags',
            ['side:web', 'side:api', 'scope:collection', 'feature:collection-a'],
            'must have exactly one "side:" tag, found 2',
        ],
        ['has no scope tag', ['side:web', 'feature:collection-a'], 'must have exactly one "scope:" tag, found 0'],
        [
            'has two scope tags',
            ['side:web', 'scope:collection', 'scope:core', 'feature:collection-a'],
            'must have exactly one "scope:" tag, found 2',
        ],
        ['has no feature tag', ['side:web', 'scope:collection'], 'must have exactly one "feature:" tag, found 0'],
    ])('reports a library that %s', (_description, tags, expectedProblem) => {
        // Given
        const libraries = replacing(webFeature, libraryAt(webFeature.root, webFeature.sourceFolders, tags));

        // When
        const problems = findInconsistencies(workspaceOf(libraries));

        // Then
        expect(problems).toContainEqual(`${webFeature.root} ${expectedProblem}`);
    });

    it.each([
        ['presentation on the api side', apiFeature, 'presentation', 'api'],
        ['domain in a common library outside core', commonContract, 'domain', 'common'],
        ['application in a common library', commonCoreTypes, 'application', 'common'],
        ['a folder that is not a layer', webFeature, 'utils', 'web'],
    ])('reports %s', (_description, library, folder, side) => {
        // Given
        const libraries = replacing(library, libraryAt(library.root, [...library.sourceFolders, folder]));

        // When
        const problems = findInconsistencies(workspaceOf(libraries));

        // Then
        expect(problems).toContainEqual(`${library.root}/src/${folder} is not a folder allowed on the ${side} side`);
    });

    it('allows a testing folder and domain in the common core', () => {
        // Given
        const libraries = replacing(commonCoreTypes, libraryAt(commonCoreTypes.root, ['domain', 'testing']));

        // When, Then
        expect(findInconsistencies(workspaceOf(libraries))).toEqual([]);
    });

    it('reports a layer folder that has no alias', () => {
        // Given
        const aliases = Object.fromEntries(
            Object.entries(workspaceOf(consistentLibraries).aliases).filter(([alias]) => alias !== aliasOf(webFeature, 'domain')),
        );

        // When
        const problems = findInconsistencies(workspaceOf(consistentLibraries, { aliases }));

        // Then
        expect(problems).toEqual([`${webFeature.root}/src/domain has no alias @cbv/web/collection/a/domain`]);
    });

    it('reports an alias that points at a file that does not exist', () => {
        // Given
        const aliases = {
            ...workspaceOf(consistentLibraries).aliases,
            '@cbv/web/gone/x/domain': ['./libs/web/gone/x/src/domain/index.ts'],
        };

        // When
        const problems = findInconsistencies(workspaceOf(consistentLibraries, { aliases }));

        // Then
        expect(problems).toEqual(['alias @cbv/web/gone/x/domain points at ./libs/web/gone/x/src/domain/index.ts, which does not exist']);
    });
});

describe('the real workspace', () => {
    it('is consistent: tags, constraints, layer folders and aliases', () => {
        // Given the libraries, aliases and constraints of this repository
        const workspace = describeWorkspace(repositoryRoot);

        // When they are checked
        const problems = findInconsistencies(workspace);

        // Then every library carries its three tags, every feature has its constraint, and every layer folder is allowed and aliased
        expect(problems).toEqual([]);
        expect(workspace.libraries.length).toBeGreaterThan(0);
    });
});
