---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Commit hooks

## Context and Problem Statement

A bad message (ADR-0002) or a badly formatted file is cheapest to fix before it
is committed, and a secret must never reach the public repository. Which tools
check a commit, and where do they run?

## Considered Options

* Husky with commitlint, lint-staged and gitleaks
* Lefthook in place of Husky and lint-staged: rejected, its hooks are entries in
  a config file instead of plain scripts.
* Checks in CI only: rejected, a secret is already public when CI finds it.

## Decision Outcome

Chosen option: "Husky with commitlint, lint-staged and gitleaks", because its
hooks are short scripts in the repository that anyone can read.

* **Message.** The `commit-msg` hook runs commitlint, which checks the rules of
  ADR-0002 that a tool can check. The others are left to review.
* **Scopes.** The scopes of features are computed from the folders under
  `libs/`. Only the other scopes are listed by hand.
* **Files.** The `pre-commit` hook scans the staged changes for secrets with
  gitleaks. Then lint-staged lints and formats the staged files only.
* **gitleaks.** It is installed by hand, because it is not an npm package. The
  hook fails with an install hint when it is missing.
* **Systems.** The hooks run on Linux and Windows, so text files have LF line
  endings.
* **CI.** Hooks can be skipped, so CI checks messages and secrets again, and
  lint and format too.

### Consequences

* Good, because most mistakes are stopped before they enter the history.
* Good, because a new feature becomes a valid scope without a config edit.
* Bad, because every contributor has to install gitleaks.
* Bad, because every commit takes longer.
