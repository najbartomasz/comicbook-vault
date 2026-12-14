---
status: accepted
date: 2026-12-14
decision-makers: Tomasz Najbar
---

# Coverage thresholds

## Context and Problem Statement

Tests should show that code is exercised, and an untested file must not hide.
Vitest's v8 coverage reports only the files that tests import, so a file no
test imports would pass its threshold unseen. The libraries have four layers
(ADR-0009). Apps and the plugin have entry points, such as `main.ts`, that
have no unit tests.

Which bar applies to which project?

## Decision Drivers

* An untested file counts as uncovered.
* Each layer folder is held to its own bar, so a folder's bar can change on
  its own later.
* The api and common libraries get their thresholds from the generators.
* A plain Vitest run during TDD is not held to the thresholds.

## Considered Options

* One flat global threshold
* 100 percent per layer folder, with a flat floor for apps and the plugin
* 100 percent everywhere
* Report coverage without a threshold

## Decision Outcome

Chosen option: "100 percent per layer folder, with a flat floor for apps and
the plugin", because it fails on untested files and keeps a lower bar only
where entry points make 100 percent unreachable. These rules apply:

* **Libraries.** An api or common library holds 100 percent lines, branches,
  functions and statements in each layer folder, as one glob threshold per
  folder (`src/<layer>/**`) and no global threshold. `coverage.include` is
  `src/**/*.ts`. Barrels (`src/*/index.ts`), specs and `src/testing/**` are
  excluded. The `feature` and `layer` generators write these.
* **Web libraries.** A web library's `test` target carries a 100 percent
  threshold over its whole source, because the builder's own options have no
  per-folder thresholds.
* **Apps and the plugin.** `apps/web` and `tools/archkit` hold a flat 80
  percent. `apps/api` holds 100 percent: the explicit `@Inject(Token)`
  convention (ADR-0013, narrowed in ADR-0007) keeps its branch count
  coverable, so the gate is reachable.
* **Switch.** Coverage is switched on by each project's `test` target
  (`--coverage`, or the builder's `coverage` option in `apps/web`), not by the
  Vitest config, so a plain run is not held to it.

### Consequences

* Good, because an untested file fails the gate in `apps/api` and in the
  per-layer libraries instead of passing unseen, and `tools/archkit` counts it
  in its total.
* Good, because a new api or common library gets the same gate from the
  generator.
* Bad, because `apps/web` counts only the files its tests import, so an
  untested file there is not counted.
* Bad, because a file directly in `src/`, outside a layer folder, has no
  threshold.
* Bad, because 100 percent invites tests written to reach lines. Mutation
  testing (ADR-0017) checks the assertions.

### Confirmation

The generator specs check the include, the exclude and the threshold per
layer folder. Adding an untested file under `src/` of `apps/api` makes
`nx test api` fail, and removing the spec of `db-schema` fails its gate.

## Pros and Cons of the Options

### One flat global threshold

* Good, because it is one number.
* Bad, because the average hides an untested layer.

### 100 percent per layer folder, with a flat floor for apps and the plugin

* Good, because layers get the full bar and entry points do not.
* Bad, because the floor is a number chosen by hand.

### 100 percent everywhere

* Good, because there are no exceptions.
* Bad, because entry points have no unit tests.

### Report coverage without a threshold

* Good, because nothing blocks work.
* Bad, because nothing stops decay.

## More Information

The first threshold set was written by hand for `db-schema`, and `apps/api`
kept its 100 percent from its first spec.
