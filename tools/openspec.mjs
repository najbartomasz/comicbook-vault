// Runs the pinned OpenSpec CLI with its telemetry and registry check off.
// Its only other opt-out is a per-user global config, so this wrapper sets
// the environment variable for the one command and nothing is set globally.
//
// Usage: node tools/openspec.mjs <openspec arguments>
// Tests: node --test tools/openspec.spec.mjs

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const OPENSPEC_BIN_PATH = fileURLToPath(new URL('../node_modules/@fission-ai/openspec/bin/openspec.js', import.meta.url));

/**
A copy of `environment` with OpenSpec's telemetry and registry check off.
*/
export function buildEnvironment(environment) {
    return { ...environment, OPENSPEC_TELEMETRY: '0' };
}

/**
Runs OpenSpec with the given arguments and returns its exit code.
*/
function runCli(commandLineArguments) {
    const result = spawnSync(process.execPath, [OPENSPEC_BIN_PATH, ...commandLineArguments], {
        stdio: 'inherit',
        env: buildEnvironment(process.env),
    });
    return result.status;
}

if (import.meta.main) {
    process.exitCode = runCli(process.argv.slice(2));
}
