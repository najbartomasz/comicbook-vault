// The canary harness. It copies the fixture workspace to tmp/, writes one source file into the copy,
// lints that file with the real shared boundary rules and returns the ESLint messages.
//
// The fixture is a real Nx workspace so that the boundary rule has a real project graph, and it sits
// inside the repository (tmp/ is ignored by git) so that node_modules resolve. ESLint runs as a child
// process because Nx caches the workspace root from the working directory when it is first imported.

import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export interface CanaryRequest {
    // The file the import is written into, relative to the fixture workspace root.
    readonly from: string;
    readonly importText: string;
}

export interface CanaryMessage {
    readonly ruleId: string | null;
    readonly message: string;
    readonly severity: number;
}

interface EslintFileReport {
    readonly messages: readonly CanaryMessage[];
}

interface ProcessResult {
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: number | null;
}

// Something went wrong in the harness itself, as opposed to the lint finding a boundary violation.
export class CanaryHarnessError extends Error {
    public override readonly name = 'CanaryHarnessError';
}

const repositoryRoot = path.resolve(import.meta.dirname, '../../../..');
const fixtureRoot = path.join(import.meta.dirname, 'fixture');
const canaryParentFolder = path.join(repositoryRoot, 'tmp');
const moduleBoundariesUrl = pathToFileURL(path.join(repositoryRoot, 'eslint', 'module-boundaries.mjs')).href;
const nxScript = path.join(repositoryRoot, 'node_modules', 'nx', 'dist', 'bin', 'nx.js');
const eslintScript = path.join(repositoryRoot, 'node_modules', 'eslint', 'bin', 'eslint.js');

// ESLint exits with 1 when it found lint errors, which is the normal outcome of a canary.
const eslintExitCodeWithLintErrors = 1;

// The boundary rule prints this and skips itself when the project graph has not been built.
const skippedRuleWarning = 'No cached ProjectGraph is available';

// The workspace's ESLint config: TypeScript parsing, the Nx plugin and the real boundary rules, with the
// feature constraints of the fixture workspace.
export function buildEslintConfigText(boundariesModuleUrl: string): string {
    return [
        "import nx from '@nx/eslint-plugin';",
        `import { createBoundaryConfig } from ${JSON.stringify(boundariesModuleUrl)};`,
        "import featureConstraints from './feature-constraints.json' with { type: 'json' };",
        '',
        'export default [',
        "    ...nx.configs['flat/base'],",
        "    ...nx.configs['flat/typescript'],",
        '    ...createBoundaryConfig({ rootPath: import.meta.dirname, featureConstraints }),',
        '];',
        '',
    ].join('\n');
}

// The messages of the one file ESLint linted, or a harness error when its output cannot be trusted.
export function parseEslintOutput({ stdout, stderr, exitCode }: ProcessResult): readonly CanaryMessage[] {
    if (stdout.includes(skippedRuleWarning)) {
        throw new CanaryHarnessError(`The boundary rule was skipped because the project graph is missing:\n${stdout}`);
    }
    if (exitCode !== 0 && exitCode !== eslintExitCodeWithLintErrors) {
        throw new CanaryHarnessError(`ESLint failed with exit code ${String(exitCode)}:\n${stderr}`);
    }
    const reports = JSON.parse(stdout) as readonly EslintFileReport[];
    const [onlyReport, ...otherReports] = reports;
    if (onlyReport === undefined || otherReports.length > 0) {
        throw new CanaryHarnessError(`Expected ESLint to lint exactly one file but it reported on ${String(reports.length)}`);
    }
    return onlyReport.messages;
}

// The environment of a child process: ours without the Nx variables of the task that runs us, and no daemon.
function childEnvironment(): NodeJS.ProcessEnv {
    const environmentWithoutNx = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('NX_')));
    return { ...environmentWithoutNx, NX_DAEMON: 'false' };
}

function runNodeScript(scriptPath: string, scriptArguments: readonly string[], workingDirectory: string): Promise<ProcessResult> {
    return new Promise((resolveResult, rejectResult) => {
        const child = spawn(process.execPath, [scriptPath, ...scriptArguments], { cwd: workingDirectory, env: childEnvironment() });
        const outputChunks: Buffer[] = [];
        const errorChunks: Buffer[] = [];
        child.stdout.on('data', (chunk: Buffer) => {
            outputChunks.push(chunk);
        });
        child.stderr.on('data', (chunk: Buffer) => {
            errorChunks.push(chunk);
        });
        child.on('error', rejectResult);
        child.on('close', (exitCode) => {
            resolveResult({
                stdout: Buffer.concat(outputChunks).toString('utf8'),
                stderr: Buffer.concat(errorChunks).toString('utf8'),
                exitCode,
            });
        });
    });
}

async function prepareWorkspace(workspace: string, { from, importText }: CanaryRequest): Promise<void> {
    await cp(fixtureRoot, workspace, { recursive: true });
    await writeFile(path.join(workspace, 'eslint.config.mjs'), buildEslintConfigText(moduleBoundariesUrl));
    await mkdir(path.dirname(path.join(workspace, from)), { recursive: true });
    await writeFile(path.join(workspace, from), `${importText}\n`);
}

// Writes the import into a copy of the fixture workspace, lints it and returns the ESLint messages.
export async function runCanary(request: CanaryRequest): Promise<readonly CanaryMessage[]> {
    await mkdir(canaryParentFolder, { recursive: true });
    const workspace = await mkdtemp(path.join(canaryParentFolder, 'canary-'));
    try {
        await prepareWorkspace(workspace, request);
        const graph = await runNodeScript(nxScript, ['show', 'projects'], workspace);
        if (graph.exitCode !== 0) {
            throw new CanaryHarnessError(`Building the fixture project graph failed:\n${graph.stdout}\n${graph.stderr}`);
        }
        return parseEslintOutput(await runNodeScript(eslintScript, ['--format', 'json', request.from], workspace));
    } finally {
        await rm(workspace, { recursive: true, force: true, maxRetries: 5 });
    }
}
