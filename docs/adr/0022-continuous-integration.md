---
status: accepted
date: 2026-12-16
decision-makers: Tomasz Najbar
---

# Continuous integration

## Context and Problem Statement

Pull requests have to be checked before they reach `main` (ADR-0021), and the
checks have to run the same way on every change. Git hooks check a commit on
the maintainer's machine, but they can be skipped with `--no-verify`
(ADR-0020).

Which checks run in CI, how are they organized, and which of them block a
merge?

## Decision Drivers

* What the hooks check is checked again where it cannot be skipped.
* The code has to work on Linux and on Windows, so both are exercised.
* The title and body of a pull request are linted, because they become the
  squash commit (ADR-0021).
* The setup steps are written once.

## Considered Options

* Five GitHub Actions jobs, four of them using one shared setup action
* One job that runs everything
* The setup steps repeated in each job
* An external CI service

## Decision Outcome

Chosen option: "Five GitHub Actions jobs, four of them using one shared setup
action", because each required check reports on its own and the setup lives in
one place. These rules apply:

* **Triggers.** The workflow runs on pull requests (opened, edited,
  synchronize, reopened) and on pushes to `main`. `edited` makes a change to
  the title or description run all five jobs again, which is how `commitlint`
  sees a corrected title. The concurrency group is the ref and cancels the run
  in progress, also on `main`.
* **Required checks.** The job ids are the required-check names of ADR-0021.
  Never rename them casually.
* **Setup.** A composite action installs pnpm and Node, installs the
  dependencies from the frozen lockfile with Husky switched off, so CI never
  installs the Git hooks, sets the Nx base and head SHAs and restores the Nx
  cache, keyed by commit with a fallback per operating system. A job that uses
  this local action checks out the repository with full history first.
* **quality.** The format check on the whole workspace, then lint, typecheck,
  test and build on the affected projects only.
* **e2e.** Installs Chromium, runs the affected end-to-end tests and uploads
  the Playwright report and test results when it fails.
* **commitlint.** Runs on pull requests only. It lints the title and body
  together, which become the squash commit, and then every commit on the
  branch. The title and body reach the script through `env`, never
  interpolated into it, and carriage returns are stripped. A Renovate pull
  request uses the relaxed config of ADR-0020, chosen from the PR author.
* **windows-smoke.** Builds and tests `api`, `web` and `api-db-schema` on
  Windows, with Bash as the shell. It installs Chromium, because the web unit
  tests run in it. It is a smoke test, not a full run.
* **gitleaks.** Needs no setup, because its action downloads its own gitleaks.
  Its pull request comments are off, and a leak fails the check. It has its own
  read permissions for contents and pull requests, in place of the workflow's.
  The action needs no license key only because this is a personal account.
* **Permissions.** The workflow can read contents and actions. `actions: read`
  is for `nx-set-shas`, which looks up the last successful run on a push.
* **openspec.** Its job is added when OpenSpec is installed.

### Consequences

* Good, because what the hooks check is checked again where `--no-verify`
  cannot skip it.
* Good, because the code is exercised on Linux and, as a smoke test, on
  Windows.
* Bad, because lint, typecheck, test and end-to-end tests run on affected
  projects only, so they depend on the base SHA that `nx-set-shas` finds.
* Bad, because Windows gets a smoke test and not the full set.
* Bad, because the job ids and the required checks are tied by name.
* Bad, because the gitleaks action would need a license if the repository
  moved to an organization.

### Confirmation

Every pull request shows the five checks, and the ruleset of ADR-0021 blocks
the merge until they pass. The exit drill of ADR-0021 shows that `commitlint`
fails on a bad title and on an empty body.

## Pros and Cons of the Options

### Five GitHub Actions jobs, four of them using one shared setup action

* Good, because each required check reports on its own and runs in parallel.
* Good, because the setup is written once.
* Bad, because each job installs the dependencies again.

### One job that runs everything

* Good, because the dependencies are installed once.
* Bad, because one failure hides the others, and Windows cannot be mixed in.

### The setup steps repeated in each job

* Good, because every job is readable on its own.
* Bad, because a change to the setup has to be made in every job.

### An external CI service

* Good, because it could offer faster machines.
* Bad, because it is one more service to configure, and the repository is
  already on GitHub.

## More Information

* ADR-0002 defines the message that the `commitlint` job checks.
* ADR-0020 holds the hooks and the relaxed Renovate config.
* ADR-0021 holds the ruleset that requires these checks.
