---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# Naming and generators

## Context and Problem Statement

A library has a name in many places: its folder, its Nx project, its tags, the
import aliases of its layers and the scope of the commits that change it.
Tools and people look for these names, and the dependency rules read some of
them. If each one is chosen by hand, they drift apart, and a library made with
a slightly different shape escapes the rules.

What are the names, who may create a library or a layer, and where do the
shared domain types live?

## Decision Drivers

* A name can be derived from the other names of the same library.
* The names the dependency rules read are never typed by hand.
* Every library and layer has the same shape, so one set of rules fits all.
* The names stay readable in a commit log and in an import statement.

## Considered Options

* Structured names, and libraries created only by generators
* Structured names, and libraries created by hand or with any Nx generator
* Free names, chosen for each library

## Decision Outcome

Chosen option: "Structured names, and libraries created only by generators",
because the generators can write every name, tag, alias, layer folder and
coverage threshold in one step, so none of them is typed by hand and none can
differ between libraries. These rules apply:

* **Libraries.** A library is at `libs/<side>/<scope>/<feature>`, and its Nx
  project is named `<side>-<scope>-<feature>`, for example `api-db-schema`.
  Its tags are `side:<side>`, `scope:<scope>` and
  `feature:<scope>-<feature>`. Names are in kebab-case.
* **Sides and shared scopes.** The sides are `web`, `api` and `common`; the
  architecture decision also reserves a `service` side. A feature on both
  sides gets a common library for its contract. The scopes `core` and `db` are
  shared: every feature may import them. Any other scope names an area of the
  business, and is chosen when its first feature is created.
* **Aliases.** Each layer folder has one import alias,
  `@cbv/<side>/<scope>/<feature>/<layer>`, which points at the `index.ts` of
  that folder. `@cbv` is the prefix of the whole workspace, including the
  archkit plugin.
* **Apps.** The apps are `web`, `api` and `web-e2e`, and carry the tag
  `type:app`.
* **Commit scopes.** The scope of a commit is the feature it changes, as
  `<scope>-<feature>`, or one of a short list of scopes for the rest of the
  repository. For now the list is kept in `AGENTS.md`.
* **Generators only.** The `feature` generator creates a feature's libraries
  with their tags, aliases, layer folders, coverage thresholds and constraint
  entry, and adds the page and route of a web feature and the module of an api
  feature. The `layer` generator adds a missing optional layer to an existing
  library. They are the only way to create libraries and layers. The two
  libraries that were made by hand before the generators existed, `core-ui`
  and `db-schema`, have the same shape.
* **The plugin.** The generators live in `tools/archkit`, which is not tagged.
  It is under `tools/` and not in `libs/`, so the dependency rules and the
  consistency checks of the libraries do not apply to it.
* **Shared domain types.** Domain types that both sides need live in
  `libs/common/core/types`, in its `domain` folder, with the alias
  `@cbv/common/core/types/domain` and the tags `side:common`, `scope:core` and
  `feature:core-types`. The library does not exist yet, because which types
  are needed is not known before a feature needs one. The generators cannot
  create it as they are: they make a common library only for the contract of a
  feature on both sides. The first feature that needs a shared type extends
  them to create it.

### Consequences

* Good, because the generators write the names, tags and aliases, and the
  consistency tests check that each library has one value on every tag axis,
  only the layer folders its side may have, and an alias for every layer.
* Good, because every library has the same shape, so the same rules fit it.
* Good, because a commit scope tells which feature a change belongs to.
* Bad, because a library cannot be created by hand, so a change to the shape of
  every library is a change to the generators and their tests.
* Bad, because the list of extra commit scopes has to be kept in step with the
  repository by hand until a tool computes it.

### Confirmation

The consistency tests in `tools/archkit` check the tags, layer folders and
aliases of every library, and the generator tests check what each generator
writes.

## Pros and Cons of the Options

### Structured names, and libraries created only by generators

* Good, because no name, tag or alias is typed by hand.
* Good, because a change to the shape of libraries is made in one place.
* Bad, because the generators have to be built and tested, and they can lag
  behind what a new kind of library needs.

### Structured names, and libraries created by hand or with any Nx generator

* Good, because it needs no generator of our own.
* Bad, because the Nx generators write their own shape, which the rules have to
  be bent around, and a hand-made library can differ in small ways.

### Free names, chosen for each library

* Good, because it is the easiest to start with.
* Bad, because the dependency rules would read names that nothing keeps
  consistent.

## More Information

This follows [ADR-0009](0009-four-layer-architecture.md), which decides the
libraries and layers that are named here, and
[ADR-0010](0010-module-boundaries.md), whose rules read the tags. The commit
header format is in [ADR-0002](0002-commit-message-convention.md).
