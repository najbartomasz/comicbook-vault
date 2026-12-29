---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Dependency updates

## Context and Problem Statement

Dependencies that nobody updates become a risk, and a new release can be broken
or malicious. The maintainer's registry also serves a version only some time
after its release, so CI could accept one that cannot be installed locally. How
are dependencies kept current and safe?

## Considered Options

* Hosted Renovate, with a waiting time for new releases
* Dependabot: rejected, it needs no extra app, but its grouping and hold rules
  were not shown to be enough.
* Self-hosted Renovate: rejected, it needs a token and a schedule to look after.
* Updates by hand: rejected, they are forgotten.

## Decision Outcome

Chosen option: "Hosted Renovate, with a waiting time for new releases", because
one file in the repository controls it, and there is nothing to host.

* **Waiting time.** pnpm refuses a version that is younger than the registry's
  waiting time, also in CI. Renovate waits a day longer, so it proposes only
  what can be installed. Both numbers are in `pnpm-workspace.yaml` and
  `renovate.json` and change together.
* **Urgent fixes.** One package can be excluded from the waiting time for a
  while, with a comment.
* **Merging.** Patch updates of dev dependencies merge themselves when the
  checks pass. A person merges everything else.
* **Groups.** Packages that have to match are updated together.
* **Nx.** Its updates are labelled `needs-nx-migrate` and never merge
  themselves. The maintainer runs `nx migrate` on the branch and all checks
  before merging.
* **Holds.** A version that cannot be used yet is held back in `renovate.json`,
  with the reason next to it.
* **Commits.** Updates have the scope `deps`. Production dependencies have the
  type `fix`, the others `chore`.
* **Advisories.** The nightly run fails on serious ones. They are fixed and not
  ignored: by an update, or by a narrow override in `pnpm-workspace.yaml` until
  the parent package has caught up.
* **Scanning.** CodeQL scans the code. GitHub scans for secrets, blocks a push
  that contains one and sends Dependabot alerts. Dependabot opens no pull
  requests, because Renovate does.

### Consequences

* Good, because updates are small and arrive by themselves.
* Good, because a merged version is old enough for the maintainer's registry.
* Bad, because every update is late by the waiting time.
* Bad, because Nx updates need manual work.
* Bad, because Renovate is a third-party app that can write to the repository.
