---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Mutation testing

## Context and Problem Statement

Coverage (ADR-0020) shows that a line ran, not that a test would notice if it
were wrong. Mutation testing changes the code and looks for a test that fails.
How is it used?

## Considered Options

* Stryker, as a report
* Stryker with a minimum score: rejected, a number that is set early blocks
  work.
* Review only: rejected, nobody can try every change by hand.

## Decision Outcome

Chosen option: "Stryker, as a report", because it shows which change no test
noticed, without blocking work.

* **Run.** `pnpm run mutate`, and every night in CI. It writes an HTML report.
* **Scope.** The api app and libraries. `stryker.config.mjs` has the list.
* **Survivors.** A change that no test noticed gets a test. If it is not
  behaviour, such as the text of a log line, it is disabled with a comment that
  gives the reason.

### Consequences

* Good, because it finds missing checks behind full coverage.
* Bad, because nothing fails, so somebody has to read the report.
* Bad, because it gets slower as the code grows.
