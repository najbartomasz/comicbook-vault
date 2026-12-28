// The canary harness. It copies the fixture workspace to tmp/, writes one source file into the copy,
// lints that file with the real shared boundary rules and returns the ESLint messages.
//
// The fixture is a real Nx workspace so that the boundary rule has a real project graph, and it sits
// inside the repository (tmp/ is ignored by git) so that node_modules resolve. ESLint runs as a child
// process because Nx caches the workspace root from the working directory when it is first imported.

import { spawn, type ChildProcess } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Linter } from 'eslint';

export interface CanaryRequest {
    // The file the import is written into, relative to the fixture workspace root.
    readonly from: string;
    readonly importText: string;
}

export interface CanaryMessage {
    readonly ruleId: Linter.LintMessage['ruleId'];
    readonly message: string;
    readonly severity: number;
}

interface EslintFileReport {
    readonly filePath: string;
    readonly messages: readonly CanaryMessage[];
}

interface ProcessResult {
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: ChildProcess['exitCode'];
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

// The messages of every file ESLint linted, by path in the workspace, or a harness error when its output cannot be trusted.
export function parseEslintOutput(
    { stdout, stderr, exitCode }: ProcessResult,
    workspace: string,
): ReadonlyMap<string, readonly CanaryMessage[]> {
    if (stdout.includes(skippedRuleWarning)) {
        throw new CanaryHarnessError(`The boundary rule was skipped because the project graph is missing:\n${stdout}`);
    }
    if (exitCode !== 0 && exitCode !== eslintExitCodeWithLintErrors) {
        throw new CanaryHarnessError(`ESLint failed with exit code ${String(exitCode)}:\n${stderr}`);
    }
    const reports = JSON.parse(stdout) as readonly EslintFileReport[];
    return new Map(reports.map(({ filePath, messages }) => [toWorkspacePath(path.relative(workspace, filePath)), messages]));
}

const toWorkspacePath = (relativePath: string): string => relativePath.split(path.sep).join('/');

interface PlacedCanary<Request extends CanaryRequest> {
    readonly request: Request;
    readonly file: string;
}

// The file each request is written to. The first request on a file keeps its path, because some rules depend on
// the exact name; a later one gets its index before the extension, in the same folder, so the paths never collide.
function placeCanaries<Request extends CanaryRequest>(requests: readonly Request[]): readonly PlacedCanary<Request>[] {
    const usedPaths = new Set<string>();
    return requests.map((request, index) => {
        const file = usedPaths.has(request.from)
            ? request.from.replace(
                  /^(.*?\/[^/.]+)(\..*)$/,
                  (_match, beforeExtension: string, extension: string) => `${beforeExtension}-${String(index)}${extension}`,
              )
            : request.from;
        usedPaths.add(file);
        return { request, file };
    });
}

export function assignCanaryFiles(requests: readonly Pick<CanaryRequest, 'from'>[]): readonly string[] {
    return placeCanaries(requests.map(({ from }) => ({ from, importText: '' }))).map(({ file }) => file);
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

async function prepareWorkspace(workspace: string): Promise<void> {
    await cp(fixtureRoot, workspace, { recursive: true });
    await writeFile(path.join(workspace, 'eslint.config.mjs'), buildEslintConfigText(moduleBoundariesUrl));
}

async function writeCanaryFile(workspace: string, file: string, { importText }: CanaryRequest): Promise<void> {
    await mkdir(path.dirname(path.join(workspace, file)), { recursive: true });
    await writeFile(path.join(workspace, file), `${importText}\n`);
}

// Writes every import into its own file of one copy of the fixture workspace and lints them all in one ESLint run.
// The project graph is built before the files are written, so the canaries add no dependencies to it and cannot
// form cycles with each other. Returns the messages of each request.
export async function runCanaries<Request extends CanaryRequest>(
    requests: readonly Request[],
): Promise<ReadonlyMap<Request, readonly CanaryMessage[]>> {
    await mkdir(canaryParentFolder, { recursive: true });
    const workspace = await mkdtemp(path.join(canaryParentFolder, 'canary-'));
    try {
        await prepareWorkspace(workspace);
        const graph = await runNodeScript(nxScript, ['show', 'projects'], workspace);
        if (graph.exitCode !== 0) {
            throw new CanaryHarnessError(`Building the fixture project graph failed:\n${graph.stdout}\n${graph.stderr}`);
        }
        const placed = placeCanaries(requests);
        await Promise.all(placed.map(({ request, file }) => writeCanaryFile(workspace, file, request)));
        const lint = await runNodeScript(eslintScript, ['--format', 'json', ...placed.map(({ file }) => file)], workspace);
        const messagesByFile = parseEslintOutput(lint, workspace);
        return new Map(
            placed.map(({ request, file }) => {
                const messages = messagesByFile.get(file);
                if (messages === undefined) {
                    throw new CanaryHarnessError(`ESLint did not report on ${file}`);
                }
                return [request, messages];
            }),
        );
    } finally {
        await rm(workspace, { recursive: true, force: true, maxRetries: 5 });
    }
}
