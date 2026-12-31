---
status: accepted
date: 2026-12-31
decision-makers: Tomasz Najbar
---

# Unused code detection

## Context and Problem Statement

Unused files, exports and dependencies pile up, and lint does not see them
across projects. What finds them?

## Considered Options

* Knip
* depcheck: rejected, it checks dependencies only.
* ts-prune: rejected, it checks exports only.
* Lint and review only: rejected, unused code goes unnoticed.

## Decision Outcome

Chosen option: "Knip", because it finds unused files, exports and dependencies
across projects.

* **When.** It runs in the `quality` job of CI, so a finding blocks the merge.
* **Exceptions.** A false positive is excluded in the config of Knip, with a
  reason.

### Consequences

* Good, because dead code and unused dependencies are caught.
* Bad, because generators and dynamic loading can cause false positives, so the
  config needs upkeep.
