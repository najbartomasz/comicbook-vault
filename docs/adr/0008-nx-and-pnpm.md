---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Nx and pnpm

## Context and Problem Statement

One repository holds the web app, the api and the libraries they share. It needs
a tool that runs their tasks and knows how they depend on each other, and a
package manager that installs the same packages everywhere and runs no unknown
code.

## Considered Options

* Nx with pnpm
* Nx with npm: rejected, its flat `node_modules` lets code import packages that
  it does not declare.
* Nx with Bun: rejected, Nx cannot write pruned lockfiles for it.

## Decision Outcome

Chosen option: "Nx with pnpm", because Nx has generators and boundary rules for
both frameworks, and pnpm is strict about undeclared imports and install
scripts.

* **Workspace.** Libraries are reached through the `paths` aliases in
  `tsconfig.base.json`. They are not pnpm packages and use no project
  references, because Nx's Angular plugin does not support that setup.
* **Pinned versions.** `package.json` pins pnpm and the dependencies, and
  `.node-version` pins Node.js.
* **Install scripts.** A dependency runs its install script only if
  `pnpm-workspace.yaml` allows it.
* **Registry.** No registry address is committed, also not in the lockfile, so
  every machine can use its own.
* **Cache.** Nx caches results locally. No remote cache is used.

### Consequences

* Good, because local and CI installs give the same packages.
* Good, because an install script cannot run unnoticed.
* Bad, because the `paths` setup is not what Nx suggests for new workspaces, so
  leaving it later would be a migration.
