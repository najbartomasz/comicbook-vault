// The pure parts of the canary harness: where each case's file goes, and how the one ESLint report
// is read back into messages per case. Spawning the real tools is covered by canary.spec.ts.

import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { assignCanaryFiles, CanaryHarnessError, parseEslintOutput } from './run-canary';

const workspace = path.join(path.sep, 'tmp', 'canary-workspace');
const reportOf = (relativePath: string, messages: readonly object[]): object => ({
    filePath: path.join(workspace, relativePath),
    messages,
});
const lintOutput = (reports: readonly object[], exitCode = 1): { stdout: string; stderr: string; exitCode: number } => ({
    stdout: JSON.stringify(reports),
    stderr: '',
    exitCode,
});

describe('assignCanaryFiles', () => {
    it('keeps the path of a case that is alone on its file', () => {
        // Given two cases on different files
        const requests = [{ from: 'libs/web/a/src/domain/canary.ts' }, { from: 'libs/web/a/src/test-setup.ts' }];

        // When the files are assigned
        const files = assignCanaryFiles(requests);

        // Then each case keeps its own path
        expect(files).toEqual(['libs/web/a/src/domain/canary.ts', 'libs/web/a/src/test-setup.ts']);
    });

    it('gives a case that shares its file with an earlier case a numbered name in the same folder', () => {
        // Given three cases on the same file, one of them a spec file
        const requests = [
            { from: 'libs/web/a/src/domain/canary.ts' },
            { from: 'libs/web/a/src/domain/canary.ts' },
            { from: 'libs/web/a/src/domain/canary.spec.ts' },
            { from: 'libs/web/a/src/domain/canary.spec.ts' },
        ];

        // When the files are assigned
        const files = assignCanaryFiles(requests);

        // Then the first case on each file keeps its name and the later ones are numbered before the extension
        expect(files).toEqual([
            'libs/web/a/src/domain/canary.ts',
            'libs/web/a/src/domain/canary-1.ts',
            'libs/web/a/src/domain/canary.spec.ts',
            'libs/web/a/src/domain/canary-3.spec.ts',
        ]);
    });

    it('never returns the same path twice', () => {
        // Given many cases on one file
        const requests = Array.from({ length: 20 }, () => ({ from: 'libs/web/a/src/domain/canary.ts' }));

        // When the files are assigned
        const files = assignCanaryFiles(requests);

        // Then every path is distinct
        expect(new Set(files).size).toBe(20);
    });
});

describe('parseEslintOutput', () => {
    it('returns the messages of every linted file, keyed by its path in the workspace', () => {
        // Given one report that covers two files
        const first = { ruleId: 'boundaries/dependencies', message: 'no policy', severity: 2 };
        const output = lintOutput([reportOf('libs/a/src/domain/canary.ts', [first]), reportOf('libs/a/src/domain/canary-1.ts', [])]);

        // When it is parsed
        const messagesByFile = parseEslintOutput(output, workspace);

        // Then each file has its own messages, under a forward-slash path
        expect(messagesByFile.get('libs/a/src/domain/canary.ts')).toEqual([first]);
        expect(messagesByFile.get('libs/a/src/domain/canary-1.ts')).toEqual([]);
    });

    it('fails when the boundary rule was skipped for lack of a project graph', () => {
        // Given the warning the Nx rule prints when it has no graph
        const output = { stdout: 'No cached ProjectGraph is available', stderr: '', exitCode: 0 };

        // When it is parsed, then the harness fails instead of reporting no messages
        expect(() => parseEslintOutput(output, workspace)).toThrow(CanaryHarnessError);
    });

    it('fails when ESLint itself crashed', () => {
        // Given an exit code that is neither success nor lint errors
        const output = { stdout: '', stderr: 'boom', exitCode: 2 };

        // When it is parsed, then the harness fails
        expect(() => parseEslintOutput(output, workspace)).toThrow(CanaryHarnessError);
    });
});
