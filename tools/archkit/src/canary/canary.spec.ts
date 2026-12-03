// Boundary canaries: each case writes one illegal import into a throwaway copy of the fixture
// workspace, lints it with the real shared boundary rules and expects the rule to complain.
// Run them alone with: pnpm nx test archkit -- -t canary

import { describe, expect, it } from 'vitest';
import { runCanary } from './run-canary';

interface CanaryCase {
    readonly name: string;
    // The file the import is written into, relative to the fixture workspace root.
    readonly from: string;
    readonly importText: string;
    readonly expectRule: string;
    readonly expectMessageIncludes: string;
}

// Starting a copy of the workspace, building its project graph and running ESLint takes a while.
const canaryTimeoutInMilliseconds = 60_000;

const boundaryRule = '@nx/enforce-module-boundaries';

// Fixture files and the alias of the api library, shared by the sentinel and the controls so that they
// cannot drift apart: the controls only vouch for the sentinel while they use the same names.
const webCanaryFile = 'libs/web/collection/a/src/application/canary.ts';
const apiCanaryFile = 'libs/api/collection/a/src/application/canary.ts';
const apiLayerAlias = '@cbv/api/collection/a/application';
const apiLayerRelativePathFromWeb = '../../../../../api/collection/a/src/application/index';

// Cases the boundary rules cannot catch yet. They must fail until the rules arrive; a case that
// starts passing means its rule landed, so move it to a table of real canary cases.
const knownGapCases: readonly CanaryCase[] = [
    {
        name: 'a web library importing an api library is not reported while the constraints are empty',
        from: webCanaryFile,
        importText: `import '${apiLayerAlias}';`,
        expectRule: boundaryRule,
        expectMessageIncludes: 'A project tagged with "side:web" can only depend on libs tagged with',
    },
];

// Imports the rule reports whatever the constraints are. A known gap that fails is only meaningful if
// the harness can report an error at all and the alias of the sentinel resolves to a project, and a
// crashed harness or a broken fixture would also make a known gap "fail". These cases rule that out.
const harnessControlCases: readonly CanaryCase[] = [
    {
        name: 'a relative import across libraries is reported, so the harness returns real lint errors',
        from: webCanaryFile,
        importText: `import '${apiLayerRelativePathFromWeb}';`,
        expectRule: boundaryRule,
        expectMessageIncludes: 'Projects cannot be imported by a relative or absolute path',
    },
    {
        name: 'a library importing its own alias is reported, so the alias of the api library resolves to a project',
        from: apiCanaryFile,
        importText: `import '${apiLayerAlias}';`,
        expectRule: boundaryRule,
        expectMessageIncludes: 'Projects should use relative imports to import from other files within the same project',
    },
];

function reportedBy({ expectRule, expectMessageIncludes }: CanaryCase): unknown {
    return expect.objectContaining({ ruleId: expectRule, message: expect.stringContaining(expectMessageIncludes) as unknown });
}

describe('canary', { timeout: canaryTimeoutInMilliseconds }, () => {
    it.each(harnessControlCases)('control: $name', async (harnessControlCase) => {
        // Given an import the boundary rule reports whatever the constraints are
        // When the shared boundary rules lint it
        const messages = await runCanary(harnessControlCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(harnessControlCase));
    });

    it.fails.each(knownGapCases)('known gap: $name', async (knownGapCase) => {
        // Given an illegal import written into the fixture workspace
        // When the shared boundary rules lint it
        const messages = await runCanary(knownGapCase);

        // Then the expected rule reports it
        expect(messages).toContainEqual(reportedBy(knownGapCase));
    });
});
