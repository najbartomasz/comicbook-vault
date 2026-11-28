---
status: accepted
date: 2026-11-28
decision-makers: Tomasz Najbar
---

# Nx monorepo with pnpm

## Context and Problem Statement

comicbook-vault is one repository with an Angular web app, a Nest api and
shared libraries. Its architecture rules are enforced by project tags and
Nx's module-boundaries lint rule, and Nx's generators create the Angular and
Nest projects, so Nx is taken as given for this record. What is left to decide
is the package manager it runs on and how the workspace is configured.

Installing a dependency can run that dependency's own scripts on every
machine that installs it, so the install step is also a security question.
The repository is public, and its contributors may use a different package
registry than CI does.

Which package manager should the Nx workspace use, and how should installs,
versions and the cache be set up?

## Decision Drivers

* Everyone, and CI, should run the same package manager version and get the
  same dependency tree from the lockfile.
* Dependency install scripts run arbitrary code, so they should be off unless
  someone decided they are needed.
* Code should only import packages listed in `package.json`, not their
  transitive dependencies.
* The lockfile must not tie the repository to one registry, because local
  installs and CI may use different ones.
* Nx should read the package manager's lockfile and write pruned lockfiles
  for it.
* Nothing may assume one operating system, and no account or service should be
  needed to work in the repository.

## Considered Options

* Nx with pnpm
* Nx with npm
* Nx with Bun

## Decision Outcome

Chosen option: "Nx with pnpm", because it blocks dependency install scripts by
default, keeps `node_modules` strict, keeps registry URLs out of the lockfile
and Nx writes pruned lockfiles for it. These rules apply:

* **Workspace style.** The workspace is an integrated Nx workspace that maps
  libraries with `paths` aliases in `tsconfig.base.json`. It does not use the
  TypeScript solution setup (project references), because Nx's Angular
  generators reject that setup. For the same reason the libraries are not
  pnpm workspace packages, so `pnpm-workspace.yaml` has no `packages:` list.
* **Pinned versions.** `packageManager` in `package.json` pins the exact pnpm
  version, `engines.node` limits the Node.js range, and `.node-version` names
  the Node.js version.
* **Install scripts.** A dependency's install script runs only if it is listed
  as `true` in `allowBuilds` in `pnpm-workspace.yaml`. A package that is listed
  as `false` is denied on purpose. An entry is added together with the tool
  that needs it, and the list itself lives in that file, not in this ADR.
* **Registry-neutral lockfile.** `pnpm-workspace.yaml` does not set
  `lockfileIncludeTarballUrl`, and no project `.npmrc` commits a registry, so
  `pnpm-lock.yaml` holds names, versions and integrity hashes but no registry
  URLs. A contributor's machine and CI can then install from different
  registries, as long as both serve the same package contents.
* **Cache.** Nx caches task results on the machine that ran them. No remote
  cache is part of this decision.

### Consequences

* Good, because a dependency's install script cannot run unnoticed: it has to
  be added to a reviewed file first.
* Good, because code cannot import a transitive dependency it did not declare.
* Good, because the same lockfile installs from any registry that serves the
  same packages.
* Good, because the pinned versions make local and CI installs match.
* Bad, because a new dependency with an install script needs a decision and a
  line in `pnpm-workspace.yaml` before it works.
* Bad, because the `paths` setup is not the style Nx defaults to for several
  of its presets, so moving to the solution setup later would be a migration.
* Bad, because pnpm is a second tool to pin and upgrade next to Node.js.

### Confirmation

Nothing automated checks these rules yet. pnpm itself fails the install when a
dependency's install script is not listed in `allowBuilds`, and reviews check
the rest:

* A diff of `pnpm-workspace.yaml` shows every change to the allow-list.
* `pnpm-workspace.yaml` has no `packages:` key, and once `tsconfig.base.json`
  exists, it holds the `paths` aliases.
* `grep -c 'tarball:' pnpm-lock.yaml` prints `0`, meaning no registry URLs.
* `packageManager` and `engines` in `package.json` match what this ADR says.

## Pros and Cons of the Options

### Nx with pnpm

The workspace runs on pnpm, pinned through `packageManager`.

* Good, because dependency install scripts are blocked by default and allowed
  one package at a time in `pnpm-workspace.yaml`.
* Good, because `node_modules` is strict, so imports of undeclared transitive
  dependencies fail.
* Good, because the lockfile can be written without registry URLs.
* Good, because Nx reads its lockfile and writes pruned lockfiles for it.
* Bad, because it is an extra tool to install and pin, where npm already comes
  with Node.js.
* Bad, because contributors who know npm have to learn pnpm's settings.

### Nx with npm

The workspace runs on npm, which comes with Node.js.

* Good, because there is nothing extra to install or pin.
* Good, because most contributors already know it and Nx reads and prunes its
  lockfile.
* Bad, because its default `node_modules` layout is flat, so code can import
  transitive dependencies it never declared. A linked layout exists but is
  opt-in.
* Bad, because how strictly npm blocks install scripts depends on its major
  version: older majors still run unreviewed scripts unless
  `strict-allow-scripts` is set, and the npm that ships with Node.js can be
  one of them.

### Nx with Bun

The workspace runs on Bun as package manager.

* Good, because installs are fast.
* Neutral, because Nx detects Bun and reads `bun.lock`, but it is not the
  package manager Nx's own tooling is built around.
* Bad, because Nx cannot write pruned lockfiles for Bun: it skips the lockfile
  and leaves `bun install` to the user. npm and pnpm get pruned lockfiles.
* Bad, because adding a second runtime next to Node.js for installs adds a
  tool to learn and pin without a gain this project needs.

## More Information

This ADR records facts that were true on 2026-11-28 and may stop being true.
Revisit it when one of these happens:

* **Angular and the TypeScript solution setup.** The Nx Angular plugin throws
  when the solution setup is used and points to an open Angular issue. Nx
  recognises that setup by a `packages:` list in `pnpm-workspace.yaml`, so
  keeping the list out is what keeps it off. Revisit the workspace style when
  the guard is removed or the issue closes, and check this rule if Nx changes
  how it detects the setup.
* **Major upgrades.** The exact versions of Nx, pnpm and Node.js are pinned
  in `package.json` and `.node-version`, not here. A major upgrade of pnpm
  needs its own check against the registries in use, and of any of the three
  against the rules above, before the pin moves.
* **Lockfile URLs.** pnpm can write a `tarball:` entry, for example for a
  package that does not come from a registry. If `grep` finds `tarball:`
  entries, find out why before committing.
* **Remote caching.** Whether to connect Nx Cloud is not decided here. If it is
  connected later, that is a new decision.

Related: the Nx documentation at <https://nx.dev> and the pnpm documentation
at <https://pnpm.io>.
