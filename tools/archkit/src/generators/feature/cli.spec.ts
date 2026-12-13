import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repositoryFolder = path.resolve(import.meta.dirname, '../../../../..');

// Vitest loads TypeScript differently from Nx, so a unit test cannot tell whether Nx can load the generator: an import
// that works under Vitest can be undefined when Nx loads the module as CommonJS. This runs the real CLI in a dry run,
// which writes nothing, and checks the two steps that import the TypeScript compiler API.
describe('the feature generator as Nx loads it', { timeout: 60_000 }, () => {
    it('runs from the command line and edits the routes and AppModule', () => {
        // Given the real workspace
        // When Nx runs the generator for a feature on both sides, without writing
        const result = spawnSync(
            path.join(repositoryFolder, 'node_modules/.bin/nx'),
            [
                'g',
                '@cbv/archkit:feature',
                '--scope=collection',
                '--name=loadcheck',
                '--side=both',
                '--layers=application,infrastructure,presentation',
                '--dry-run',
                '--no-interactive',
            ],
            { cwd: repositoryFolder, encoding: 'utf8', env: { ...process.env, NX_DAEMON: 'false', NO_COLOR: '1', FORCE_COLOR: '0' } },
        );

        // Then the page step added its route, and the module step registered the module
        const output = `${result.stdout}${result.stderr}`;
        expect(output).toContain('UPDATE apps/web/src/app/app.routes.ts');
        expect(output).toContain('UPDATE apps/api/src/app/app.module.ts');
    });
});
