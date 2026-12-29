---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Coverage

## Context and Problem Statement

Untested code should be noticed. An average over a whole project can hide an
untested layer, and a file that no test imports can be missing from the report.
How much has to be covered?

## Considered Options

* Full coverage for libraries, a lower bar where it cannot be reached
* One bar for everything: rejected, it is too low for libraries or too high for
  code that only starts an app.
* A report without a bar: rejected, nothing stops the coverage from falling.

## Decision Outcome

Chosen option: "Full coverage for libraries, a lower bar where it cannot be
reached", because business code is in the libraries, and it can be tested in
full.

* **Libraries.** 100 percent. In api and common libraries every layer folder has
  to reach it on its own, and the generators write that setting. In web
  libraries it applies to the whole library, because the builder has no setting
  per folder.
* **Apps and tools.** The bar is set in the config of each project. It is
  lowered only with a reason.
* **Untested files.** They count as uncovered, where the test tool allows it.
* **When.** The `test` target measures coverage. A plain Vitest run does not, so
  it stays usable during TDD.

### Consequences

* Good, because an untested layer fails the tests.
* Bad, because in the web app a file that no test imports is not counted.
* Bad, because a full bar invites tests that run code without checking it.
