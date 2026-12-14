---
status: accepted
date: 2026-12-14
decision-makers: Tomasz Najbar
---

# Mutation testing

## Context and Problem Statement

100 percent coverage shows that every line ran, not that a test fails when the
line is wrong. Mutation testing changes the code and checks that a test
fails.

## Decision Drivers

* Assertions that fail when the code changes.
* A result that is readable now, with no failing build while the setup is
  young.
* Little configuration, and it works with Vitest and the Nx layout.

## Considered Options

* Stryker with the Vitest runner, as a report
* Stryker with a break threshold
* No mutation testing
* Review only

## Decision Outcome

Chosen option: "Stryker with the Vitest runner, as a report", because it needs
little setup and shows exactly which change survived. These rules apply:

* **Run.** `pnpm run mutate` writes an HTML report to `reports/mutation/`.
  Git ignores the report and Stryker's sandbox folder.
* **Scope.** It mutates `libs/api/*/*` and `apps/api`, except `main.ts`, specs
  and every `index.ts`. Common libraries have no logic yet and web libraries
  run in a browser, so neither is mutated. `tools/archkit` is not, because its
  tests spawn processes.
* **No break threshold.** Adding one needs its own ADR.
* **Survivors.** A surviving mutant is killed by a test, or marked with
  `// Stryker disable next-line <mutators>: <reason>` when it is not
  behaviour, such as the wording of a log line. A mutant that has no effect
  yet stays until the code makes it real.

### Consequences

* Good, because the first run found four real gaps behind full coverage, and
  killing them raised the score of `apps/api` from 87 to 98 percent.
* Good, because the report names the exact change that survived.
* Bad, because nothing fails the build, so a report nobody reads is worth
  nothing.
* Bad, because the run time grows with the code.

### Confirmation

`stryker run --dryRunOnly` succeeds. Removing an assertion, such as the
shutdown-listener check in `apps/api/src/app/app.module.spec.ts`, makes the
matching mutant in `configure-app.ts` survive in the report.

## Pros and Cons of the Options

### Stryker with the Vitest runner, as a report

* Good, because it reads without failing builds.
* Bad, because it is easy to ignore.

### Stryker with a break threshold

* Good, because the score cannot slip.
* Bad, because a number set early blocks work.

### No mutation testing

* Good, because there is no extra tool.
* Bad, because coverage alone cannot judge assertions.

### Review only

* Good, because it needs no tooling.
* Bad, because a reviewer cannot try every change by hand.

## More Information

pnpm does not link the runner next to Stryker's core, so the config names the
plugin. A later ADR sets a break threshold, and decides whether web libraries
and `tools/archkit` are mutated.
