---
status: accepted
date: 2026-11-30
decision-makers: Tomasz Najbar
---

# Lint and format toolchain

## Context and Problem Statement

Code in this repository should follow one style and avoid common mistakes
without anyone arguing about it in review. Two jobs are involved: formatting,
which is layout only, and linting, which finds likely bugs and unclear code.
Mixing them makes a tool report layout problems as errors and makes two tools
fight over the same lines.

The repository is TypeScript with Angular and NestJS, built with Nx. Nx
generators run a formatter on the files they write, so the formatter has to be
one Nx can detect. The maintainer is learning, so the tools and their rules
should be explainable, and the strictness decided in ADR-0004 is meant to be
backed by a type-aware linter.

## Decision Drivers

* Formatting and linting should be separate, and the linter must not report
  layout.
* Lint rules should use type information, so they catch what the compiler's
  flags do not.
* There should be exactly one lint config, so no project can drift.
* A lint block should be added only together with files it can lint, so every
  block is verified when it lands.
* A disabled rule should always have a written reason.

## Considered Options

* ESLint with Prettier
* Biome
* Oxc, with oxlint and oxfmt

## Decision Outcome

Chosen option: "ESLint with Prettier", because typescript-eslint gives
type-aware rules that fit the strictness of ADR-0004, Nx detects Prettier from
its config file, and both tools have wide plugin and editor support. These rules
apply:

* **One root lint config.** `eslint.config.mjs` at the repository root is the
  only lint config. It may import rule options from helper modules under
  `eslint/`. Projects are generated without their own linter setup, and
  Nx infers each project's `lint` target from the root config.
* **Rule sets.** The root config composes the Nx base and TypeScript configs, the
  strict and stylistic type-checked sets of typescript-eslint, the recommended
  sets of the sonarjs and unicorn plugins, and the Prettier config last, so
  ESLint reports only code problems and never layout.
* **Blocks arrive with their files.** The Angular, NestJS, Vitest and Playwright
  blocks, and the module-boundaries rule, are added in the commit that creates
  the first files they lint, never earlier.
* **No type-aware linting of JavaScript.** Files matching `*.js`, `*.mjs` and
  `*.cjs` are linted without type information.
* **Every disable has a reason.** A rule that is turned off or relaxed carries a
  one-line comment next to it in the config saying why. The reasons live there,
  not in this record, so adding or removing a disable does not need a new ADR.
* **Prettier formats code.** It uses single quotes and a print width of 140
  columns, and takes indentation and line endings from `.editorconfig`. `.jsonc`
  files get no trailing commas, because editors flag them. The lockfile is
  ignored.
* **Markdown is not formatted.** Prettier ignores Markdown, because it would
  rewrite accepted ADRs and reflow whole paragraphs on small edits. Markdown
  line length is checked by markdownlint-cli2 with a single rule, 80 columns,
  which exempts tables and code blocks and reports without rewrapping.

### Consequences

* Good, because type-aware rules catch mistakes that the compiler flags miss.
* Good, because one root config means one place to read and change a rule.
* Good, because formatting never causes a lint error, and lint never changes
  layout.
* Good, because a disabled rule's reason sits next to it, where a reader will
  see it.
* Bad, because type-aware linting is slower than syntax-only linting.
* Bad, because ESLint and Prettier are two tools with separate configs.
* Bad, because Markdown has no automatic formatting, so long lines are fixed by
  hand after the lint reports them.
* Bad, because a lint block added later can miss files written before it.

### Confirmation

`pnpm exec eslint eslint.config.mjs` lints the config itself and must be clean,
`pnpm nx format:check --all` checks formatting and `pnpm exec markdownlint-cli2`
checks Markdown line length. Review checks the rest: a diff of
`eslint.config.mjs` shows every added or removed disable, and each one must
carry its reason.

## Pros and Cons of the Options

### ESLint with Prettier

* Good, because typescript-eslint provides type-aware rules.
* Good, because Nx picks up Prettier from `.prettierrc`, so generators format
  their output the same way.
* Good, because the plugins and editor extensions are widely used and
  documented.
* Bad, because it is two tools, and the type-aware rules are slower than a
  single native tool.

### Biome

* Good, because one tool formats and lints, and it is fast.
* Bad, because its type-aware linting is less complete than typescript-eslint's,
  and it covers only part of the sonarjs and unicorn rule sets.
* Bad, because Nx detects Prettier and the Nx lint plugins target ESLint.

### Oxc, with oxlint and oxfmt

* Good, because both tools are fast, and Nx can detect oxfmt.
* Bad, because it has fewer rules than ESLint with these plugins, and its
  type-aware linting is still maturing.

## More Information

The lint rules are in `eslint.config.mjs`, the formatter settings in
`.prettierrc` and `.prettierignore`, and the Markdown rule in
`.markdownlint-cli2.jsonc`.
