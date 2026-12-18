// Tests for tools/openspec.mjs, which runs the pinned OpenSpec CLI with its
// telemetry and registry check off, the same way on every system.
// Run them with: node --test tools/openspec.spec.mjs

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildEnvironment } from './openspec.mjs';

const SCRIPT_PATH = fileURLToPath(new URL('openspec.mjs', import.meta.url));

// The real installed package, so the tests also fail when the pin is gone.
const INSTALLED_VERSION = JSON.parse(
    fs.readFileSync(new URL('../node_modules/@fission-ai/openspec/package.json', import.meta.url), 'utf8'),
).version;

/**
Runs the script as a command, the way `pnpm openspec` does.
*/
function runScript(...commandLineArguments) {
    return spawnSync(process.execPath, [SCRIPT_PATH, ...commandLineArguments], { encoding: 'utf8' });
}

describe('the environment OpenSpec runs in', () => {
    test('has telemetry switched off, whatever it was before', () => {
        // Given
        const environment = { OPENSPEC_TELEMETRY: '1' };

        // When
        const result = buildEnvironment(environment);

        // Then
        assert.equal(result.OPENSPEC_TELEMETRY, '0');
    });

    test('keeps the other variables and leaves the original untouched', () => {
        // Given
        const environment = { PATH: '/usr/bin', HOME: '/home/someone' };

        // When
        const result = buildEnvironment(environment);

        // Then
        assert.equal(result.PATH, '/usr/bin');
        assert.equal(result.HOME, '/home/someone');
        assert.deepEqual(environment, { PATH: '/usr/bin', HOME: '/home/someone' });
    });
});

describe('the command', () => {
    test('runs the installed OpenSpec and prints its output', () => {
        // Given / When
        const result = runScript('--version');

        // Then
        assert.equal(result.status, 0);
        assert.equal(result.stdout.trim(), INSTALLED_VERSION);
    });

    test('fails with a non-zero code when OpenSpec fails', () => {
        // Given / When
        const result = runScript('no-such-command');

        // Then
        assert.notEqual(result.status, 0);
    });
});
