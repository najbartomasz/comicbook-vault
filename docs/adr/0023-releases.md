---
status: accepted
date: 2026-12-16
decision-makers: Tomasz Najbar
---

# Releases

## Context and Problem Statement

The workspace needs versions, a changelog and tagged releases that come from
the commit history that ADR-0002 defines. The applications are not published
to npm. The repository protects `main` with a ruleset (ADR-0021), and a
release commits and pushes to it.

How are releases made, and how does a release reach `main`?

## Decision Drivers

* The version and the changelog come from the conventional commits, not from
  hand edits.
* One version and one tag cover the whole workspace.
* Nothing is published to npm.
* The first release has to work with no tag yet.

## Considered Options

* `nx release` from a manually started workflow
* An automatic release on every merge
* Manual tagging and a hand-written changelog
* A separate release tool

## Decision Outcome

Chosen option: "`nx release` from a manually started workflow", because it
derives the version and the changelog from the commits with the tool the
workspace already uses, and a person decides when to release. These rules
apply:

* **One version.** `api` and `web` are released together as one fixed group,
  with the tag `v{version}`, a root `CHANGELOG.md` and a GitHub release.
  Changelogs per project are off.
* **Scopes.** `useCommitScope` is off. By default Nx counts a commit towards
  the version only when its scope names a released project or is empty, and
  counts every other commit as a patch at most. Most scopes here are library
  names, so a `feat` would otherwise only bump the patch.
* **Version 0.x.** While the version is 0.x, Nx shifts derived and typed bumps
  down: `minor` gives a patch and `major` gives a minor. Only an exact version,
  such as `0.1.0`, chooses the result.
* **Manifests.** `api` and `web` each carry a private `package.json` that holds
  the version. Nx writes each new version into it, and the first release reads
  its starting version from it.
* **First release.** The disk fallback for the current version and the
  changelog's automatic start reference make the first release work with no
  tag and without `--first-release`.
* **Commit.** The release commit is `chore(release): v{version}` with a body,
  so it follows ADR-0002.
* **Workflow.** `release.yml` runs on `workflow_dispatch`, with an optional
  version or bump, and an empty input derives the version from the commits. The
  input reaches the script through `env`. It is the only workflow with
  `contents: write`.
* **No npm.** Nothing is published, because the workflow passes
  `--skip-publish` and the manifests are private. Both are there on purpose.
* **Open item: pushing to `main`.** `nx release` commits, tags and pushes by
  itself. The ruleset of ADR-0021 has no bypass actor, so the push is rejected.
  Nx pushes atomically, so nothing half-done reaches the remote, but the push
  fails after the commit and the tag exist locally, and the GitHub release is
  never created. The workflow is still active and would fail at the push, so it
  is not run until a later ADR settles this. The options are:
  * A deploy key that may bypass the ruleset. The release commit then skips the
    required checks, and the private key is kept as a repository secret.
  * A GitHub App token, or the repository admin running the release locally,
    as other bypasses. Whether a personal-account repository can list a GitHub
    App as a bypass actor is still to be checked.
  * A release pull request. The version and the changelog are made on a branch
    and merged by squash, so the commit on `main` has a new SHA, and the tag
    and the GitHub release have to be made after the merge. That splits
    `nx release` into steps.

  A push made with `GITHUB_TOKEN` starts no other workflow, so `ci` would not
  run on a release commit pushed that way. The same holds for a branch pushed
  or a pull request opened with that token: the five required checks would
  never report, and the pull request could not be merged. The release pull
  request option therefore needs a token other than `GITHUB_TOKEN`.

### Consequences

* Good, because the version and the changelog follow the commits.
* Good, because one tag covers the whole workspace.
* Bad, because while the version is 0.x a derived bump is lower than the
  commits suggest, so an exact version is used to choose it.
* Bad, because releases cannot run until the open item is settled.
* Bad, because the apps carry manifests that exist only to hold the version.

### Confirmation

`pnpm nx release --dry-run --skip-publish` shows the version, the changelog and
the tag, and writes nothing. With no tag yet it reports that it falls back to
the version in the manifests. After a release, `git log -1 --format=%B | pnpm
exec commitlint` lints the release commit.

## Pros and Cons of the Options

### `nx release` from a manually started workflow

* Good, because the version and the changelog come from the commits.
* Good, because a person decides when a release happens.
* Bad, because it pushes to `main` by itself, which the ruleset rejects.

### An automatic release on every merge

* Good, because no one has to start a release.
* Bad, because every merge would release, including documentation changes.

### Manual tagging and a hand-written changelog

* Good, because it needs no tooling.
* Bad, because the version and the changelog can disagree with the commits.

### A separate release tool

* Good, because it could be built for releases from the start.
* Bad, because it is one more tool next to Nx, which already knows the
  projects.

## More Information

* ADR-0002 defines the commit messages that the version is derived from.
* ADR-0021 records that the ruleset has no bypass actor.
* ADR-0022 describes the checks that a pull request must pass.
