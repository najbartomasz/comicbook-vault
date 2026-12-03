// The module boundary rules. The root eslint.config.mjs and the canary harness in tools/archkit both
// import this file, so the rules the canaries test are the rules the workspace lints with.

const codeFiles = ['**/*.{ts,mts,cts,js,mjs,cjs}'];

export const boundaryConfig = [
    {
        files: codeFiles,
        rules: {
            '@nx/enforce-module-boundaries': ['error', { depConstraints: [] }],
        },
    },
];
