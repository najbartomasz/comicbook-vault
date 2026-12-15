import { readdirSync } from 'node:fs';
import path from 'node:path';

const FIXED_SCOPES = ['repo', 'ci', 'deps', 'adr', 'openspec', 'release', 'web', 'api', 'web-e2e', 'archkit'];

// Lists the names of the folders directly inside a folder, or nothing when the folder does not exist.
function listSubfolderNames(folder: string): string[] {
    try {
        return readdirSync(folder, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name);
    } catch {
        return [];
    }
}

// Lists the <scope>-<feature> names found under one side, such as libs/web.
function listScopesOfSide(sideFolder: string): string[] {
    return listSubfolderNames(sideFolder).flatMap((scopeName) =>
        listSubfolderNames(path.join(sideFolder, scopeName)).map((featureName) => `${scopeName}-${featureName}`),
    );
}

// Computes every valid commit scope: one <scope>-<feature> per libs/<side>/<scope>/<feature> folder
// (the same feature on several sides counts once) plus the fixed scopes, sorted.
// It imports only node: modules because commitlint loads this file directly.
export function computeCommitScopes(workspaceRoot: string): string[] {
    const libsFolder = path.join(workspaceRoot, 'libs');
    const featureScopes = listSubfolderNames(libsFolder).flatMap((sideName) => listScopesOfSide(path.join(libsFolder, sideName)));

    return [...new Set([...FIXED_SCOPES, ...featureScopes])].toSorted((first, second) => first.localeCompare(second));
}
