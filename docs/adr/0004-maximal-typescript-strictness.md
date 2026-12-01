---
status: superseded by ADR-0006
date: 2026-11-30
decision-makers: Tomasz Najbar
---

# Maximal TypeScript strictness

## Context and Problem Statement

comicbook-vault is TypeScript throughout: an Angular web app, a NestJS api
and shared libraries. TypeScript can be configured anywhere from permissive to
very strict. Loosening a setting later is cheap, while tightening it later means
fixing every file written under the looser one, so the question is best settled
before the first project exists.

The code also runs in different places. Web code runs in the browser, api code
runs in Node.js, and shared code must run in both. The sides need different
libraries, ambient types and decorator settings, so one question is how much of
the configuration is shared and how much differs per side.

## Decision Drivers

* Type errors should surface at compile time, not at run time.
* The strictness should be the same everywhere, so no project can quietly be
  more permissive than the rest.
* Code that must run in the browser should not be able to use Node.js globals.
* The configuration should say only what it changes, so a reader sees which
  settings are choices and which are TypeScript's defaults.
* Relaxing a compiler flag later should be a recorded decision, not a silent
  edit.

## Considered Options

* Maximal flags in a base config, with one overlay per side
* `strict` only
* One config for every project, without overlays

## Decision Outcome

Chosen option: "Maximal flags in a base config, with one overlay per side",
because it keeps the strictness identical everywhere while letting each side
carry only the settings its environment needs. These rules apply:

* **Base config.** `tsconfig.base.json` turns on `strict` and, beyond it,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`,
  `noPropertyAccessFromIndexSignature`, `noUnusedLocals`,
  `noUnusedParameters`, `allowUnreachableCode: false`,
  `allowUnusedLabels: false`, `verbatimModuleSyntax` and
  `moduleDetection: force`. The last one makes every file a module, so a file
  without imports or exports is still checked for unused locals.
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
* **`skipLibCheck` stays off.** Nx's Angular generators write
  `skipLibCheck: true`, and that line is removed from every generated project.
* **Relaxing needs a new ADR.** Turning off or loosening any flag, setting
  `skipLibCheck`, or changing an overlay requires an ADR that supersedes this
  one and names the clash, for example the dependency whose `.d.ts` breaks.
* **Unused code is reported twice.** `noUnusedLocals` and `noUnusedParameters`
  in the compiler overlap with the unused-code rules of ESLint, from
  typescript-eslint and sonarjs. The compiler, run by the `typecheck` target,
  is the gate, and the double report in the editor is accepted.

### Consequences

* Good, because a whole class of mistakes fails the build, such as unchecked
  array access, undefined optional properties and unused code.
* Good, because every project gets the same strictness, and the web, api and
  common code each see only the libraries and globals of their environment.
* Good, because a relaxed rule is a recorded decision with a reason.
* Bad, because strict settings make code longer, for example every indexed read
  must handle `undefined`.
* Bad, because third-party code written for looser settings may clash, and the
  only remedy is a superseding ADR.
* Bad, because the overlays are a small layer of configuration to keep in sync
  with what the frameworks need.

### Confirmation

`pnpm exec tsc -p tsconfig.base.json --noEmit` checks that the base config
parses. Until a project exists it fails with the expected error "No inputs were
found". Once projects exist, the `typecheck` target of each one enforces the
flags. Review checks the rest: a diff of any `tsconfig` file shows every change
to a flag, `skipLibCheck` or an overlay, and each such change needs a
superseding ADR.

## Pros and Cons of the Options

### Maximal flags in a base config, with one overlay per side

* Good, because the strictness is written once and shared by every project.
* Good, because each side's environment differences are isolated in one small
  file.
* Bad, because the overlays add files to keep consistent.

### `strict` only

* Good, because it is one setting, and it is already TypeScript's default.
* Bad, because it leaves out checks that catch real mistakes, such as unchecked
  indexed access and unused code.

### One config for every project, without overlays

* Good, because there is a single file to read.
* Bad, because browser code could use Node.js globals, and the decorator
  settings for Angular and NestJS would have to be merged and applied to code
  that does not need them.

## More Information

The bootstrap plan is in `docs/bootstrap-plan.md`. `tsconfig.base.json` holds
the flags, and this record is the reason for them. The `target`, `module` and
`lib` settings are also in `tsconfig.base.json` and are not part of this
decision.
