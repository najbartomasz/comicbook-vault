import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { computeCommitScopes } from './commit-scopes';

const realWorkspaceRoot = path.resolve(__dirname, '../../../..');
const fixedScopes = ['ci', 'repo'];

describe('computeCommitScopes', () => {
    let workspaceRoot: string;

    // Creates an empty directory (and its parents) inside the temporary workspace.
    function makeFolder(...segments: string[]): void {
        mkdirSync(path.join(workspaceRoot, ...segments), { recursive: true });
    }

    beforeEach(() => {
        workspaceRoot = mkdtempSync(path.join(tmpdir(), 'commit-scopes-'));
        makeFolder('libs');
    });

    afterEach(() => {
        rmSync(workspaceRoot, { recursive: true, force: true });
    });

    it('gives only the fixed scopes when libs is empty', () => {
        // Given an empty libs folder

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes).toEqual(fixedScopes);
    });

    it('gives only the fixed scopes when there is no libs folder', () => {
        // Given
        rmSync(path.join(workspaceRoot, 'libs'), { recursive: true });

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes).toEqual(fixedScopes);
    });

    it('gives one scope for a feature mirrored on web, api and common', () => {
        // Given
        makeFolder('libs', 'web', 'shelf', 'catalog');
        makeFolder('libs', 'api', 'shelf', 'catalog');
        makeFolder('libs', 'common', 'shelf', 'catalog');

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes.filter((scope) => scope === 'shelf-catalog')).toEqual(['shelf-catalog']);
        expect(scopes).toHaveLength(fixedScopes.length + 1);
    });

    it('joins scope and feature with a dash', () => {
        // Given
        makeFolder('libs', 'web', 'core', 'ui');

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes).toContain('core-ui');
    });

    it('ignores files at the feature level', () => {
        // Given
        makeFolder('libs', 'web', 'core');
        writeFileSync(path.join(workspaceRoot, 'libs', 'web', 'core', 'README.md'), 'not a feature');

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes).toEqual(fixedScopes);
    });

    it('never turns a side, a scope alone or a folder inside a feature into a scope', () => {
        // Given
        makeFolder('libs', 'web', 'core', 'ui', 'src', 'domain');

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes).toEqual([...fixedScopes, 'core-ui'].toSorted((first, second) => first.localeCompare(second)));
    });

    it('returns a sorted list without duplicates', () => {
        // Given
        makeFolder('libs', 'web', 'shelf', 'catalog');
        makeFolder('libs', 'api', 'shelf', 'catalog');
        makeFolder('libs', 'api', 'db', 'schema');

        // When
        const scopes = computeCommitScopes(workspaceRoot, fixedScopes);

        // Then
        expect(scopes).toEqual([...new Set(scopes)].toSorted((first, second) => first.localeCompare(second)));
    });

    it('finds core-ui and db-schema in the real workspace', () => {
        // Given the real workspace

        // When
        const scopes = computeCommitScopes(realWorkspaceRoot, fixedScopes);

        // Then
        expect(scopes).toContain('core-ui');
        expect(scopes).toContain('db-schema');
    });
});
