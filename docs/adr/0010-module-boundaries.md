---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# Module boundaries

## Context and Problem Statement

The four-layer architecture decides what the sides, scopes, features and layers
are, and which of them may import which. A rule that only lives in a document is
broken sooner or later, and a rule that a tool enforces can still be silently
switched off by a configuration change. The rules also have two levels: between
projects, which Nx can see, and between layer folders inside one library, which
it cannot.

Which tools and rules make a broken boundary fail the build, and how do we know
that each rule still works?

## Decision Drivers

* Every boundary of the architecture is checked by a tool, not by review.
* The rules live in one file, which the lint and the canary tests both use.
* A rule that stops working is noticed, because it fails a test.
* Domain and application code stay free of frameworks, and each side keeps its
  own frameworks out of the other side.
* The cost of the tooling stays small enough for one maintainer.

## Considered Options

* Nx tags only
* eslint-plugin-boundaries only
* Nx tags between projects and eslint-plugin-boundaries between layer folders

## Decision Outcome

Chosen option: "Nx tags between projects and eslint-plugin-boundaries between
layer folders", because the layer rules also have to hold inside one library,
where Nx sees no project boundary, and the plugin alone cannot express the rules
between sides, scopes and features that Nx tags already express. We accept
having two enforcement tools. These rules apply:

* **Tags on three axes.** Every library has a side (`side:web`, `side:api` or
  `side:common`), a scope (such as `scope:core` or `scope:db`) and a feature
  (`feature:<scope>-<feature>`). The consistency test checks that each library
  has exactly one value on each axis.
* **The side table.** A web library may import web and common libraries, an api
  library may import api and common libraries, and a common library may import
  only common libraries. Apps are tagged `type:app`, not with a side, and may
  import anything. A fourth side, `service`, is reserved by the architecture
  decision for a future gateway service: no project, api included, may import
  one. That rule is not in the code yet, because no service exists. The first
  service must add it, and an exception to the rule for apps.
* **The feature rule.** A feature may import itself and the shared scopes `core`
  and `db`. There is one entry per feature in `eslint/feature-constraints.json`,
  and the `feature` generator appends it. An import has to satisfy every
  constraint that applies to its source, so the effective rule is the
  intersection of the side rule and the feature rule.
* **The layer rules.** The plugin treats each `src/<layer>/` folder as an
  element and checks imports between them, across libraries through an alias and
  inside one library through a relative path. Domain imports only domain.
  Application imports domain. Infrastructure imports domain, application and
  infrastructure. Presentation imports application and presentation. An import
  from one layer folder into another, including the same layer of another
  library, is only legal through the `index.ts` of the target. Imports inside
  one layer folder are always legal.
* **One exception for presentation.** Presentation may import the domain folder
  of the shared core types library, for example for branded ids, through its
  `index.ts`, and no other domain folder.
* **Purity bans.** Domain and application import no external package and no
  Node.js built-in. Presentation imports no external package except Angular
  ones, and not the HTTP part of `@angular/common`, which belongs to
  infrastructure; Node.js built-ins are not banned there. Api infrastructure
  imports no Angular. Web infrastructure imports no Nest, `drizzle-orm` or
  `better-sqlite3`. Every layer of a common library imports no Angular, Nest,
  `drizzle-orm`, `better-sqlite3` or Node.js built-in. Spec files may import
  any package for test utilities, but the side bans and the routing rule below
  still apply to them.
* **Routing in presentation.** Presentation of web libraries may import only
  `RouterLink` from `@angular/router`, because pages own navigation.
* **How the rules are expressed.** The Nx rule `enforce-module-boundaries`
  carries the tag rules. The plugin's `dependencies` rule carries the layer
  rules and the package bans: the default is to disallow, the policies allow
  every package first and then ban, and the last matching policy wins. The
  routing rule is a `no-restricted-imports` override for web presentation. The
  plugin's `no-unknown-files` rule makes a source file outside every layer
  folder an error.
* **One file of rules.** The rules are in `eslint/module-boundaries.mjs`, with
  the per-feature entries in `eslint/feature-constraints.json`. The workspace
  lint configuration and the canary tests both import the rules file. The
  canaries read the feature entries of their own fixture workspace.
* **Rules are tested by canaries.** The fixture is a small real Nx workspace,
  copied under `tmp/` so that `node_modules` resolve. A canary case writes one
  import into the copy and lints it in a child process with the real rules. It
  expects the rule to report the import or, for a legal import, to stay
  silent. Control cases prove that the harness itself works, and a run fails if
  the Nx rule skipped itself for lack of a project graph. A new side, layer or
  rule gets canary cases; a new library of an existing kind does not. Not every
  rule has a case yet: the canaries for `type:app`, for the web infrastructure
  ban on `better-sqlite3`, for the common bans on `drizzle-orm` and
  `better-sqlite3`, and for the application ban on Node.js built-ins are still
  to be added.
* **Consistency tests.** Rules that no linter sees are checked by a test that
  describes the workspace: the tags of every library, the layer folders each
  side may have, the path aliases and the feature entries.

### Consequences

* Good, because a broken boundary fails the lint, so it cannot be merged.
* Good, because the canaries fail if a rule that has canary cases is removed,
  loosened or stops matching, so such a rule cannot go silent unnoticed.
* Good, because the lint and the canaries use the same file of rules.
* Good, because the layer rules also hold inside one library.
* Bad, because two tools enforce boundaries, each with its own configuration
  and its own way of failing.
* Bad, because the rules, the fixture workspace and the canaries must change
  together when a side or layer is added.
* Bad, because the canaries copy a workspace and run ESLint, so they are slow
  compared with other tests.

### Confirmation

The canary tests and the consistency tests in `tools/archkit` run with the
archkit test target, and the lint runs on every project. All three are part of
the standard check before a commit.

## Pros and Cons of the Options

### Nx tags only

* Good, because it is one tool, and Nx is already in use.
* Bad, because Nx sees projects, not folders, so it cannot check layers inside
  a library.
* Bad, because it cannot ban external packages per layer.

### eslint-plugin-boundaries only

* Good, because it is one tool, and it checks folders and packages.
* Bad, because it does not read the Nx project graph, so the rules between
  sides, scopes and features would have to be written as folder patterns.

### Nx tags between projects and eslint-plugin-boundaries between layer folders

* Good, because each tool does what it is built for: Nx between projects, the
  plugin between folders and for packages.
* Bad, because there are two tools to configure and to keep consistent.

## More Information

This follows [ADR-0009](0009-four-layer-architecture.md), which decides the
sides, layers and features that these rules enforce. The canary tests are in
`tools/archkit/src/canary`.
