// How runCanaries fails when a tool it starts does not do its part. The child processes are stand-ins,
// because the real Nx and ESLint cannot be made to fail like this. canary.spec.ts runs the real ones.

import { EventEmitter } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { runCanaries } from './run-canary';

interface ProcessOutcome {
    stdout?: string;
    stderr?: string;
    exitCode: number;
}

const outcomes = vi.hoisted(() => [] as ProcessOutcome[]);

vi.mock('node:child_process', () => ({
    spawn: () => {
        const { stdout = '', stderr = '', exitCode } = outcomes.shift() ?? { exitCode: 0 };
        // The stand-in for a child process, which is an EventEmitter and not an EventTarget
        /* eslint-disable unicorn/prefer-event-target */
        const child = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() });
        /* eslint-enable unicorn/prefer-event-target */
        setImmediate(() => {
            child.stdout.emit('data', Buffer.from(stdout));
            child.stderr.emit('data', Buffer.from(stderr));
            child.emit('close', exitCode);
        });
        return child;
    },
}));

const request = { from: 'libs/web/collection/a/src/domain/canary.ts', importText: 'export {};' };

describe('runCanaries', () => {
    beforeEach(() => {
        outcomes.length = 0;
    });

    it('fails with the output of Nx when the project graph cannot be built', async () => {
        // Given
        outcomes.push({ exitCode: 1, stderr: 'the graph is broken' });

        // When, Then
        await expect(runCanaries([request])).rejects.toThrow(/Building the fixture project graph failed:[\s\S]*the graph is broken/);
    });

    it('fails when ESLint reports nothing on a file it was given', async () => {
        // Given
        outcomes.push({ exitCode: 0 }, { exitCode: 0, stdout: '[]' });

        // When, Then
        await expect(runCanaries([request])).rejects.toThrow('ESLint did not report on libs/web/collection/a/src/domain/canary.ts');
    });
});
