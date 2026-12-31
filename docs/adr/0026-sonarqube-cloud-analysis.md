---
status: accepted
date: 2026-12-31
decision-makers: Tomasz Najbar
---

# SonarQube Cloud analysis

## Context and Problem Statement

Coverage and code quality over time are not visible in one place or on the
repository page. What collects them and shows them?

## Considered Options

* SonarQube Cloud, analysed in CI
* SonarQube Cloud with its automatic analysis: rejected, it imports no coverage.
* Codecov: rejected, it reports coverage only.
* CodeQL and ESLint alone: rejected, they keep no history and give no coverage
  badge.

## Decision Outcome

Chosen option: "SonarQube Cloud, analysed in CI", because it shows coverage and
code quality together, keeps their history and has badges for the repository
page.

* **When.** The analysis runs on pull requests and on `main`.
* **Tests.** It tests every project, not only the affected ones, so the report
  covers the whole code base.
* **Merging.** The analysis is a required check, so a failed quality gate blocks
  the merge. The coverage limits stay in ADR-0020.

### Consequences

* Good, because the history of coverage and code quality is kept.
* Good, because results appear as comments on pull requests and as badges.
* Bad, because it is an outside service and needs a secret token. When it is
  down, merges have to wait.
* Bad, because the tests run a second time.
* Bad, because some findings duplicate those of ESLint and CodeQL.
* Bad, because pull requests from forks are not analysed, so the quality gate
  does not stop them.
