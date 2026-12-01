---
status: accepted
date: 2026-12-01
decision-makers: Tomasz Najbar
---

# Maximal TypeScript strictness with skipLibCheck

## Context and Problem Statement

ADR-0004 sets maximal TypeScript strictness and forbids `skipLibCheck`. In
practice four dependencies clash with that rule: the Angular generators, the
type declarations of the Nx ready signal, the browser types of Vitest, and the
type declarations of drizzle-orm. Their declaration files import optional
packages that we do not use, such as `gel` and `mysql2`, or need globals that
the project does not have, such as the DOM library.

Each clash so far cost a workaround: a dynamic import behind a hand-written
interface in the api, and the DOM library in the api spec config. The question
is whether to keep working around such files, or to stop checking the
declaration files of dependencies.

## Considered Options

* Keep `skipLibCheck` off and work around each clash
* Turn `skipLibCheck` on in the base config
* Allow it only in spec and tooling configs and in named libraries

## Decision Outcome

Chosen option: "Turn `skipLibCheck` on in the base config", because it skips
only the checking of the declaration files of dependencies. The code of this
repository is still checked in full against their types, so the strictness of
our own code does not change. This record supersedes ADR-0004 and restates its
rules, with the `skipLibCheck` rule changed. These rules apply:

* **Base config.** `tsconfig.base.json` turns on `strict` and, beyond it,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`,
  `noPropertyAccessFromIndexSignature`, `noUnusedLocals`,
  `noUnusedParameters`, `allowUnreachableCode: false`,
  `allowUnusedLabels: false`, `verbatimModuleSyntax` and
  `moduleDetection: force`. The last one makes every file a module, so a file
  without imports or exports is still checked for unused locals.
* **`skipLibCheck` is on.** `tsconfig.base.json` also sets
  `skipLibCheck: true`, and every project inherits it. A project does not set
  it again, and no project turns it off.
* **Workarounds go.** Code and configuration that exist only to avoid the
  `skipLibCheck` errors of a dependency are removed, such as the dynamic import
  of the Nx ready signal in the api and the DOM library in the api spec config.
* **Defaults are not repeated.** An option that TypeScript already enables, or
  that another option implies, is left out, so every line in the file is a
  choice. Two defaults are kept on purpose: `strict`, so a reader sees the
  baseline at a glance, and the empty `types` list of the common overlay, which
  is a guard.
* **Three overlays.** Web, common and api each extend the base and add what
  their side needs. The web overlay adds the DOM library,
  `erasableSyntaxOnly` and `experimentalDecorators`, which Angular needs. The
  common overlay adds `erasableSyntaxOnly` and an empty `types` list, which
  keeps Node.js globals out of code that must also run in the browser. The api
  overlay adds the Node.js types and both decorator flags that NestJS needs, and
  does not add `erasableSyntaxOnly`, because NestJS relies on parameter
  properties.
* **Overlays arrive with their first project.** An overlay file is created in
  the commit of the first project that extends it, not before.
* **Extending.** A project extends an overlay and never the base directly, with
  two exceptions that no overlay fits: the Playwright end-to-end project, whose
  tests run in Node.js and drive a browser, and the archkit plugin, which
  belongs to no side.
* **Relaxing needs a new ADR.** Turning off or loosening any flag, or changing
  an overlay, requires an ADR that supersedes this one and names the clash, for
  example the dependency whose `.d.ts` breaks.
* **Unused code is reported twice.** `noUnusedLocals` and `noUnusedParameters`
  in the compiler overlap with the unused-code rules of ESLint, from
  typescript-eslint and sonarjs. The compiler, run by the `typecheck` target,
  is the gate, and the double report in the editor is accepted.

### Consequences

* Good, because a dependency whose declaration files are broken, or import
  packages we do not install, no longer blocks the build and needs no
  workaround.
* Good, because every project is configured the same way, and the generators
  that write `skipLibCheck: true` need no cleanup.
* Good, because the strictness of our own code is unchanged.
* Bad, because a real mismatch between the declarations of two libraries goes
  unreported and may show up only as an `any` at an import.
* Bad, because the rule of ADR-0004 that a dependency's `.d.ts` clash needs a
  superseding ADR is gone for this one flag, and other flags still need it.

### Confirmation

`tsconfig.base.json` holds `skipLibCheck: true`, and a search of the other
`tsconfig` files finds no `skipLibCheck` line. The `typecheck` target of each
project enforces the flags, and a diff of any `tsconfig` file shows every
change to a flag or an overlay.

## Pros and Cons of the Options

### Keep `skipLibCheck` off and work around each clash

* Good, because the declaration files of dependencies are checked too.
* Bad, because four clashes in a short time each cost a workaround, and the
  workarounds add code and special cases to maintain.

### Turn `skipLibCheck` on in the base config

* Good, because it is one line, and it is the default of TypeScript, Nx,
  Angular and Nest tooling.
* Good, because it removes the existing workarounds and avoids new ones.
* Bad, because broken declarations of a dependency are not reported.

### Allow it only in spec and tooling configs and in named libraries

* Good, because production app configs would stay strict about declaration
  files.
* Bad, because it is a list of exceptions to police, and every new clash may
  need another entry.

## More Information

This record supersedes [ADR-0004](0004-maximal-typescript-strictness.md),
which keeps its text and gets only the status `superseded by ADR-0006`. The
bootstrap plan is in `docs/bootstrap-plan.md`, and `tsconfig.base.json` holds
the flags. The `target`, `module` and `lib` settings are also in
`tsconfig.base.json` and are not part of this decision.
