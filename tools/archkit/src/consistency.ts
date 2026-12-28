// The consistency checks: rules about the libraries of the workspace that no linter sees. The checks are
// pure functions of a description of the workspace; describeWorkspace reads that description from disk.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface LibraryDescription {
    // The folder of the library, relative to the workspace root: libs/<side>/<scope>/<feature>
    readonly root: string;
    readonly tags: readonly string[];
    // The folders directly under the src/ of the library
    readonly sourceFolders: readonly string[];
}

export interface WorkspaceDescription {
    readonly libraries: readonly LibraryDescription[];
    // The path aliases of tsconfig.base.json
    readonly aliases: Readonly<Record<string, readonly string[]>>;
    readonly featureConstraints: readonly { readonly sourceTag: string }[];
    // Which of the files the aliases point at exist, relative to the workspace root, without the leading ./
    readonly existingFiles: ReadonlySet<string>;
}

const featureConstraintsFile = 'eslint/feature-constraints.json';
const tagAxes = ['side', 'scope', 'feature'] as const;
const testHelperFolder = 'testing';
const librariesFolder = 'libs/';

const webLayers = ['domain', 'application', 'infrastructure', 'presentation'];
const apiLayers = ['domain', 'application', 'infrastructure'];

const valuesOfAxis = ({ tags }: LibraryDescription, axis: string): string[] =>
    tags.filter((tag) => tag.startsWith(`${axis}:`)).map((tag) => tag.slice(axis.length + 1));

// The one value of an axis, or undefined when the library has none or several, which is reported on its own.
const singleValueOfAxis = (library: LibraryDescription, axis: string): string | undefined => {
    const [onlyValue, ...otherValues] = valuesOfAxis(library, axis);
    return otherValues.length === 0 ? onlyValue : undefined;
};

// Which layer folders a side may have. Presentation is for the web side alone, and the common side holds
// the contract of a feature in infrastructure and the shared core types in domain.
function layersAllowedOn(side: string | undefined, scope: string | undefined): readonly string[] {
    const commonLayers = scope === 'core' ? ['infrastructure', 'domain'] : ['infrastructure'];
    const layersOfSide: Readonly<Record<string, readonly string[]>> = { web: webLayers, api: apiLayers, common: commonLayers };
    return Object.entries(layersOfSide).find(([name]) => name === side)?.[1] ?? [];
}

const aliasOfLayer = ({ root }: LibraryDescription, layer: string): string => `@cbv/${root.slice(librariesFolder.length)}/${layer}`;

function featuresWithoutConstraint({ libraries, featureConstraints }: WorkspaceDescription): string[] {
    const constrainedTags = new Set(featureConstraints.map(({ sourceTag }) => sourceTag));
    const featureTags = new Set(libraries.flatMap((library) => valuesOfAxis(library, 'feature')).map((feature) => `feature:${feature}`));
    return [...featureTags]
        .filter((featureTag) => !constrainedTags.has(featureTag))
        .toSorted((left, right) => left.localeCompare(right, 'en'));
}

const tagProblems = (library: LibraryDescription): string[] =>
    tagAxes
        .map((axis) => ({ axis, count: valuesOfAxis(library, axis).length }))
        .filter(({ count }) => count !== 1)
        .map(({ axis, count }) => `${library.root} must have exactly one "${axis}:" tag, found ${String(count)}`);

function allowedLayersOf(library: LibraryDescription): readonly string[] {
    return layersAllowedOn(singleValueOfAxis(library, 'side'), singleValueOfAxis(library, 'scope'));
}

function folderProblems(library: LibraryDescription): string[] {
    const allowedLayers = allowedLayersOf(library);
    const side = singleValueOfAxis(library, 'side') ?? 'unknown';
    return library.sourceFolders
        .filter((folder) => folder !== testHelperFolder && !allowedLayers.includes(folder))
        .map((folder) => `${library.root}/src/${folder} is not a folder allowed on the ${side} side`);
}

function layerAliasProblems(library: LibraryDescription, aliases: WorkspaceDescription['aliases']): string[] {
    return library.sourceFolders
        .filter((folder) => allowedLayersOf(library).includes(folder))
        .filter((layer) => !Object.keys(aliases).includes(aliasOfLayer(library, layer)))
        .map((layer) => `${library.root}/src/${layer} has no alias ${aliasOfLayer(library, layer)}`);
}

function aliasTargetProblems({ aliases, existingFiles }: WorkspaceDescription): string[] {
    return Object.entries(aliases).flatMap(([alias, targets]) =>
        targets
            .filter((target) => !existingFiles.has(target.replace(/^\.\//, '')))
            .map((target) => `alias ${alias} points at ${target}, which does not exist`),
    );
}

// Every problem found, as a sentence that names where it is. An empty list means the workspace is consistent.
export function findInconsistencies(workspace: WorkspaceDescription): string[] {
    return [
        ...featuresWithoutConstraint(workspace).map((featureTag) => `${featureTag} has no entry in ${featureConstraintsFile}`),
        ...workspace.libraries.flatMap((library) => tagProblems(library)),
        ...workspace.libraries.flatMap((library) => folderProblems(library)),
        ...workspace.libraries.flatMap((library) => layerAliasProblems(library, workspace.aliases)),
        ...aliasTargetProblems(workspace),
    ];
}

function readJsonFile(filePath: string): unknown {
    return JSON.parse(readFileSync(filePath, 'utf8'));
}

const toForwardSlashes = (filePath: string): string => filePath.split(path.sep).join('/');

// A library is a folder libs/<side>/<scope>/<feature> with a project.json.
const isLibraryProjectFile = (relativePath: string): boolean => /^[^/]+\/[^/]+\/[^/]+\/project\.json$/.test(relativePath);

function describeLibrary(rootPath: string, projectFile: string): LibraryDescription {
    const root = `${librariesFolder}${path.posix.dirname(projectFile)}`;
    const { tags = [] } = readJsonFile(path.join(rootPath, root, 'project.json')) as { tags?: string[] };
    const sourceFolders = readdirSync(path.join(rootPath, root, 'src'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
    return { root, tags, sourceFolders };
}

// Reads the libraries, the aliases and the feature constraints of the workspace at the given root.
export function describeWorkspace(rootPath: string): WorkspaceDescription {
    const projectFiles = readdirSync(path.join(rootPath, librariesFolder), { recursive: true, encoding: 'utf8' })
        .map((relativePath) => toForwardSlashes(relativePath))
        .filter((relativePath) => isLibraryProjectFile(relativePath));
    const { compilerOptions } = readJsonFile(path.join(rootPath, 'tsconfig.base.json')) as {
        compilerOptions: { paths: Record<string, string[]> };
    };
    const aliasTargets = Object.values(compilerOptions.paths).flat();
    return {
        libraries: projectFiles.map((projectFile) => describeLibrary(rootPath, projectFile)),
        aliases: compilerOptions.paths,
        featureConstraints: readJsonFile(path.join(rootPath, featureConstraintsFile)) as { sourceTag: string }[],
        existingFiles: new Set(
            aliasTargets.map((target) => target.replace(/^\.\//, '')).filter((target) => existsSync(path.join(rootPath, target))),
        ),
    };
}
