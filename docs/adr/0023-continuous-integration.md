---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Continuous integration

## Context and Problem Statement

A pull request has to be checked before it reaches `main` (ADR-0004), and the
local hooks can be skipped (ADR-0003). The code has to work on Linux and
Windows. What runs the checks, and how are they divided?

## Considered Options

* GitHub Actions, with one job per kind of check
* One job for everything: rejected, one failure hides the others, and it cannot
  run on two systems.
* Another CI service: rejected, it is one more account, and the repository is
  already on GitHub.

## Decision Outcome

Chosen option: "GitHub Actions, with one job per kind of check", because the
jobs run in parallel and each one reports its own result.

* **Pull requests.** `ci.yml` runs on every pull request and on `main`. Its jobs
  are the checks that the ruleset requires.
* **Affected.** Lint, type checks, tests and builds run only for the projects
  that a change affects.
* **Message.** The title and description of a pull request are linted together,
  because they become the commit. A pull request of Renovate has fewer rules.
* **Windows.** A smaller job builds and tests the apps on Windows.
* **Setup.** The jobs share one setup action, which installs exactly what is in
  the lockfile.
* **Safety.** Actions are pinned to a commit, and a workflow gets only the
  permissions it needs. Text from a pull request reaches a script only through
  an environment variable.
* **Nightly.** Checks that are slow or can fail without a change run every
  night. They block nothing.

### Consequences

* Good, because what the hooks check is checked again where nobody can skip it.
* Bad, because every job installs the dependencies again.
* Bad, because a problem that shows only on Windows can be missed.
