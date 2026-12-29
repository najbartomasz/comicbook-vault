---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Generators and naming

## Context and Problem Statement

The name of a library appears in its folder, project, tags, aliases and commit
scope, and the boundary rules (ADR-0012) read some of them. A library with a
slightly different name or shape escapes the rules. Who creates libraries, and
how are they named?

## Considered Options

* Our own generators
* Nx's generators: rejected, they write another shape, which has to be corrected
  by hand.
* By hand: rejected, names and settings are forgotten or mistyped.

## Decision Outcome

Chosen option: "Our own generators", because they write every name and setting
in one step, always in the same way.

* **Generators only.** Libraries and layers are created with the `feature` and
  `layer` generators in `tools/archkit`. What they cannot create yet is added to
  them first.
* **Names.** In kebab-case. The library `libs/<side>/<scope>/<feature>` is the
  project `<side>-<scope>-<feature>`, with the tags `side:<side>`,
  `scope:<scope>` and `feature:<scope>-<feature>`.
* **Aliases.** Each layer has one: `@cbv/<side>/<scope>/<feature>/<layer>`.
* **Scopes.** `core` and `db` are shared. Any other scope is an area of the
  business.
* **Apps.** They have the tag `type:app` and no side.
* **Shared types.** Domain types that both sides need go in
  `libs/common/core/types`.

### Consequences

* Good, because every library has the same shape, so one set of rules fits all.
* Bad, because a new kind of library first needs a change to the generators.
