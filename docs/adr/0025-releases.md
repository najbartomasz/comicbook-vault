---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Releases

## Context and Problem Statement

The apps need versions and a changelog that come from the commits (ADR-0002).
Nothing is published to npm. How is a release made?

## Considered Options

* `nx release`, started by hand
* A release on every merge: rejected, a change to the documentation would
  release too.
* Tags and changelog by hand: rejected, they can disagree with the commits.
* Another release tool: rejected, Nx is already here and knows the projects.

## Decision Outcome

Chosen option: "`nx release`, started by hand", because the commits decide the
version, and a person decides when.

* **Version.** `api` and `web` always have the same version and are released
  together, with one tag, one `CHANGELOG.md` and one GitHub release.
* **Scopes.** The scope of a commit does not affect the version, because most
  scopes name libraries that are not released.
* **Workflow.** `release.yml` makes the release and is started by hand. It can
  be given an exact version.
* **npm.** Nothing is published. The manifests of the apps are private and only
  hold the version.

### Consequences

* Good, because the version and the changelog follow the commits.
* Bad, because the ruleset (ADR-0004) rejects the push of a release to `main`,
  so the workflow cannot finish until a new record decides how to do that.
