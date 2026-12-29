---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Commit messages

## Context and Problem Statement

Decisions have their records (ADR-0001), but the reason for a single change is
read back in the history, which `nx release` also reads to make versions and
the changelog. Which format do commit messages follow?

## Considered Options

* Conventional Commits, tightened
* Plain Conventional Commits: rejected, its optional body lets a commit explain
  nothing.
* Free-form messages: rejected, `nx release` cannot read them.

## Decision Outcome

Chosen option: "Conventional Commits, tightened", because tools can read the
header and every commit has to explain itself.

* **Header.** `type(scope): description`. The scope is required, and the
  description is short, imperative, lower-case and without a period. A `!`
  before the colon marks a breaking change.
* **Body.** Required. It says what changed and why, not how.
* **Footers.** `Refs: ADR-NNNN` names a record that exists, and every `!`
  needs a `BREAKING CHANGE: …` footer. Other footers are added only when a tool
  reads them.
* **Squash merges.** The pull request title and description become the commit
  on `main`, so they follow the same rules.
* **Bots.** Pull requests of bots may be held to fewer rules.
* **Limits.** The types, scopes and lengths are set in the commitlint config.

### Consequences

* Good, because every change made by a person explains what it did and why.
* Bad, because even a small change needs a body.
* Bad, because a tool cannot judge whether a body explains the change.
