---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Trunk-based development

## Context and Problem Statement

`main` has to stay working and its history readable. The project has one
maintainer, so nobody else can approve a change. How do changes reach `main`,
and what protects it?

## Considered Options

* Short-lived branches and pull requests into a protected `main`
* Direct pushes to `main`: rejected, nothing checks a change before it lands.
* A long-lived `develop` branch: rejected, it has to be kept in sync and gains a
  single maintainer nothing.

## Decision Outcome

Chosen option: "Short-lived branches and pull requests into a protected `main`",
because every change is checked before it lands and becomes one commit.

* **Protection.** A GitHub ruleset lets `main` change only through a pull
  request. It blocks force pushes and deletion, and the maintainer cannot bypass
  it.
* **Checks.** The ruleset lists the CI checks that must pass, on a branch that
  is up to date with `main`. It knows them by name, so renaming a CI job means
  changing the ruleset too.
* **Approvals.** None are required, because GitHub lets nobody approve their own
  pull request.
* **Merging.** Squash only. The pull request title and description become the
  commit (ADR-0002), and the branch is deleted.
* **Branch names.** `<type>/<kebab-description>`, with the type of the pull
  request title, or `spike/<name>` for throwaways. Only review checks this.

### Consequences

* Good, because every commit on `main` is one change that passed the checks.
* Bad, because even a one-line fix needs a pull request and waits for checks.
* Bad, because the ruleset is a GitHub setting, so the repository does not show
  when it changes.
