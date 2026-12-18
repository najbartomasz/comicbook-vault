---
status: superseded by ADR-0025
date: 2026-12-17
decision-makers: Tomasz Najbar
---

# Dependency and security tooling

## Context and Problem Statement

The repository depends on many packages and on GitHub Actions, and a public
repository is exposed to known vulnerabilities in them, to mistakes in its own
code and to leaked secrets. Without a tool, dependencies change only when
someone remembers, so the jumps grow and the risk with them. The repository is
public, which makes CodeQL free, and it belongs to a personal account, so the
gitleaks action needs no license (ADR-0022).

One constraint shapes the choice. An update of Nx is not only a version bump:
the workspace then needs `nx migrate`, which runs commands and rewrites files.
A hosted update bot on a free plan cannot run commands after it bumps a
version.

Which tools keep dependencies current and the repository free of known
vulnerabilities and secrets, and how are Nx updates handled?

## Decision Drivers

* Updates arrive in small, reviewable pull requests that the existing CI checks
  before they merge.
* Routine updates cost no attention, but an update that needs a human, such as
  an Nx migration, is never merged by a bot.
* An update that passes CI but cannot run on a machine the project is developed
  on, such as a package manager release the maintainer's registry cannot serve,
  is never proposed.
* Vulnerabilities, unsafe code and secrets are caught by tools, at different
  points: before a commit, on a pull request and on a schedule.
* Nothing to host or pay for.

## Considered Options

* Hosted Renovate, with CodeQL, a nightly audit and gitleaks
* Dependabot version updates, with CodeQL, a nightly audit and gitleaks
* Self-hosted Renovate, with CodeQL, a nightly audit and gitleaks
* Manual updates and no scheduled scanning

## Decision Outcome

Chosen option: "Hosted Renovate, with CodeQL, a nightly audit and gitleaks",
because one file in the repository holds its grouping, pinning, automerge and
pnpm hold rules, its recommended preset adds digest pinning, a release delay and
weekly lock file refreshes, it needs nothing to host, and its limit, that it
cannot run `nx migrate`, is handled by one labelled manual step. These rules
apply:

* **Renovate.** The hosted Renovate GitHub App is installed on this repository
  only. Its configuration is `renovate.json`, and it is merged to `main` before
  the app is installed, so Renovate skips its onboarding pull request and opens
  the Dependency Dashboard issue and its first update pull requests instead.
* **Pinning and delay.** The `config:best-practices` preset makes Renovate's
  first pull requests pin development dependencies to exact versions and GitHub
  Actions to commit digests. It proposes an npm update only three days after its
  release, and refreshes the lock file weekly.
* **Groups.** The updates of Nx, Angular, NestJS, and of Node with its native
  modules arrive together in grouped pull requests. The Node group exists
  because a new Node version can arrive before a native module has a prebuilt
  binary for it; the Windows smoke job in CI catches one that slips through.
* **Automerge.** Patch updates of development dependencies merge themselves
  once the required checks pass. Renovate asks GitHub to merge the pull request,
  which the auto-merge setting of ADR-0021 allows. Nothing else merges itself.
* **Nx.** The Nx group never automerges and is labelled `needs-nx-migrate`. The
  maintainer applies its migrations by hand on the Renovate branch with
  `nx migrate`, runs lint, typecheck, test, build and the end-to-end tests
  locally, commits what the migrations changed and merges. Renovate then stops
  rebasing the branch, so the maintainer updates it from `main` before merging.
* **Package manager hold.** The pnpm pin in `package.json` is held below the
  next major version, because that version cannot start against a registry that
  rejects npm's abbreviated metadata request, as the maintainer's registry
  does. CI installs from the public registry, so CI would pass such an update.
  The rule is removed once the registry accepts that request.
* **Commit types.** Production dependencies get the type `fix` and everything
  else `chore`, with the scope `deps`, so a production update counts as a patch
  for the release tooling (ADR-0023). Renovate's pull requests are checked by
  the relaxed commitlint config from ADR-0020, which the CI job of ADR-0022
  picks when the author is `renovate[bot]`.
* **CodeQL.** A workflow analyses JavaScript and TypeScript on pull requests, on
  `main` and weekly. It is not a required check.
* **Nightly.** A scheduled workflow, also runnable by hand, runs the end-to-end
  tests on all three browsers without the Nx cache, mutation testing, and
  `pnpm audit`, which fails on advisories of high or critical severity. Its
  failures block no merge.
* **gitleaks.** It runs in the `pre-commit` hook and as a CI job (ADR-0020 and
  ADR-0022).
* **GitHub settings.** Secret scanning and push protection are on. Dependabot
  alerts are on and Dependabot's own pull requests are off, because Renovate
  opens them (ADR-0021).

### Consequences

* Good, because dependency updates arrive as small pull requests that CI checks,
  grouped so related packages move together.
* Good, because routine patch updates cost no attention and risky ones are
  never merged by the bot.
* Good, because secrets are checked at three points: the commit (gitleaks
  hook), the push (push protection) and the pull request (gitleaks job, which
  keeps them off `main`). Code and dependencies are scanned on a schedule.
* Bad, because every Nx update needs a manual migration, so the maintainer has
  work to do on each of them.
* Bad, because an automerged patch update is trusted on the strength of the
  required checks alone, and those checks are only as good as the tests.
* Bad, because the nightly and weekly workflows run only while the repository
  has activity: GitHub disables scheduled workflows of a public repository
  after sixty days without any, and the workflow must be enabled again in the
  Actions tab.
* Bad, because `pnpm audit` can report an advisory that has no fix yet, which
  turns the nightly red until a fix is released or the advisory is ignored in
  pnpm's audit configuration.

### Confirmation

By observation after the app is installed: the Dependency Dashboard lists no
update of the pnpm pin past the hold, Renovate's pull requests carry titles of
the form `fix(deps): …` or `chore(deps): …` and pass `commitlint`, CodeQL passes
on the pull request that adds it and on `main`, and a manual run of the nightly
workflow is green. After that, review of `renovate.json` and of the workflows is
the check; no test covers them.

## Pros and Cons of the Options

### Hosted Renovate, with CodeQL, a nightly audit and gitleaks

* Good, because one file in the repository holds the grouping, pinning,
  automerge and hold rules.
* Good, because the hosted app needs no server, token or schedule of its own.
* Good, because it reads the pnpm pin in `package.json` as a dependency, so the
  hold below the next major version is a rule in the same file.
* Bad, because the free hosted plan cannot run commands after an update, so Nx
  migrations are manual.
* Bad, because it is a third-party app with write access to the repository.

### Dependabot version updates, with CodeQL, a nightly audit and gitleaks

* Good, because it is built into GitHub, with nothing to install.
* Good, because its alerts are already on, so only the version updates would be
  added.
* Good, because it is GitHub's own service, so no third-party app gets write
  access to the repository.
* Bad, because it cannot run `nx migrate` either, so it gains nothing on the
  hardest case.
* Neutral, because whether its configuration can express the same grouping,
  pinning and hold rules was not checked in depth.

### Self-hosted Renovate, with CodeQL, a nightly audit and gitleaks

* Good, because it could run `nx migrate` after an update and open one
  complete pull request.
* Bad, because it needs a scheduled workflow and a token other than
  `GITHUB_TOKEN`, kept as a secret, since pull requests opened with that token
  start no CI (ADR-0023); that is infrastructure to keep alive for a one-person
  project.

### Manual updates and no scheduled scanning

* Good, because there is nothing to configure or trust.
* Bad, because updates and vulnerabilities are noticed only by chance, and the
  jumps grow with the time between them.

## More Information

* Renovate: <https://docs.renovatebot.com/>. The Mend Renovate GitHub App is at
  <https://github.com/apps/renovate>.
* CodeQL: <https://codeql.github.com/>.
* ADR-0020 holds the hooks and the relaxed Renovate commitlint config, ADR-0021
  the repository settings, ADR-0022 the CI jobs and ADR-0023 the releases.
* Revisit this decision if the hosted plan can run commands after an update,
  which would make the Nx migrations automatic, or if the Nx migrations turn
  out to be too heavy to apply by hand.
