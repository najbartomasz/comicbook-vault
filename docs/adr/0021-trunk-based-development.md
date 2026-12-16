---
status: accepted
date: 2026-12-16
decision-makers: Tomasz Najbar
---

# Trunk-based development

## Context and Problem Statement

Changes to the repository have to reach `main` in a way that keeps `main`
working and its history readable. The repository is public and has one
maintainer, so no second person can approve a change.

How do changes reach `main`, and what protects it?

## Decision Drivers

* `main` always passes the checks.
* The history of `main` follows ADR-0002, with one commit per change.
* A solo maintainer cannot approve their own pull request.

## Considered Options

* Short branches and pull requests into a protected `main`, with a ruleset
* The same with classic branch protection
* Direct pushes to `main`
* A long-lived `develop` branch

## Decision Outcome

Chosen option: "Short branches and pull requests into a protected `main`, with
a ruleset", because `main` then changes only through a pull request that passed
its checks, and every change becomes one commit. A ruleset is GitHub's current
mechanism, and several rulesets can apply to a branch at the same time, while
only one classic protection rule applies to a branch. These rules apply:

* **Ruleset.** One ruleset for the default branch blocks deleting it and
  force-pushing to it, requires linear history, and requires a pull request
  that is merged by squash, with 0 required approvals, because a solo
  maintainer cannot approve their own pull request. It also requires the checks
  `quality`, `e2e`, `commitlint`, `windows-smoke` and `gitleaks`, with the
  branch up to date with `main`. The checks match by name only, so the job ids
  of ADR-0022 must not be renamed.
* **No bypass.** The ruleset lists no bypass actor, so even the owner gets
  `GH013` on a direct push. The GitHub Actions app could not be listed anyway:
  for this personal-account repository GitHub answered "Actor GitHub Actions
  integration must be part of the ruleset source or owner organization".
  ADR-0023 covers what this means for releases.
* **Merge settings.** Squash is the only merge method. The squash commit is the
  PR title, a blank line and the PR body, which is the commit that ADR-0002
  describes. Branches are deleted after the merge. Auto-merge is allowed.
* **Security settings.** Secret scanning and push protection are on. Dependabot
  alerts are on, and Dependabot's own pull requests are off, because Renovate
  will open the dependency pull requests.
* **Branch names.** `<type>/<kebab-description>`, where the type is the type of
  the PR title, such as `ci/add-workflows`, and `spike/<name>` for throwaways.
  Nothing enforces this, so review checks it.
* **PR template.** `.github/pull_request_template.md` prefills the description.
  An unedited template passes `commitlint`, because its `Refs: ADR-NNNN` line
  has the right shape, so review has to catch it.

### Consequences

* Good, because `main` only changes through a pull request whose five checks
  passed.
* Good, because every change is one commit, and its message was linted as a PR
  title and body.
* Bad, because even the maintainer cannot fix `main` with a direct push.
* Bad, because every change waits a few minutes for the checks.
* Bad, because the ruleset and the job ids of ADR-0022 are tied by name.

### Confirmation

The exit drill was run on a throwaway pull request, which was closed unmerged.
Titled `update stuff`, it failed `commitlint` and could not be merged. With a
valid title and an empty description, `commitlint` failed on `body-empty`. With
a valid description it passed. A direct push to `main` was rejected with
`GH013: Repository rule violations found`. The settings can be read again with
`gh api` on the repository and its rulesets.

## Pros and Cons of the Options

### Short branches and pull requests into a protected `main`, with a ruleset

* Good, because `main` only changes through a pull request with passing checks.
* Good, because several rulesets can stack on one branch.
* Bad, because even the owner has to open a pull request for a one-line fix.

### The same with classic branch protection

* Good, because it is the older and widely known mechanism.
* Bad, because only one rule applies to a branch, so rules cannot be layered.

### Direct pushes to `main`

* Good, because there is no pull request to open.
* Bad, because nothing checks a change before it lands, and the PR title and
  body that ADR-0002 relies on do not exist.

### A long-lived `develop` branch

* Good, because `main` could move only at release time.
* Bad, because a second long-lived branch has to be merged and kept in sync,
  and a solo maintainer gains nothing from it.

## More Information

* ADR-0002 defines the commit message that the PR title and body form.
* ADR-0022 describes the checks that the ruleset requires.
* ADR-0023 describes releases and the open question of pushing to `main`.
