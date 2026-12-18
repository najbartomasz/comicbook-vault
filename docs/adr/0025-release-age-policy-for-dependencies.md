---
status: accepted
date: 2026-12-18
decision-makers: Tomasz Najbar
---

# Release age policy for dependencies

## Context and Problem Statement

ADR-0024 chose Renovate and left the delay before it proposes a version at
the three days of its recommended preset. The maintainer's registry serves a
version only after it has been published for 14 days, while CI installs from
the public registry. So a version could pass CI and be merged, yet not exist on
the registry the maintainer installs from. ADR-0024 already asks that such an
update is never proposed, but its three days do not meet that goal.

This happened. After the first Angular and lock file updates, pnpm refused to
install on the maintainer's machine, first for 18 and then for 135 lockfile
entries, with "version not present in registry manifest". An automerged patch
update of a direct development dependency did the same. While it lasts, nothing
can be added or installed locally, and the lockfile on `main` cannot be used
there.

How long should a new release wait before this repository takes it, and where
is that wait set?

## Decision Drivers

* A version that is merged must be installable on the registry the maintainer
  works with, not only in CI.
* The wait is written down in the repository, so Renovate and every pnpm that
  updates the lockfile, on the maintainer's machine or in Renovate, apply it,
  and CI refuses a lockfile that breaks it.
* No overrides and no hand-written pins of single packages, which hide the
  problem and have to be removed again. The exclude list for urgent fixes is the
  one exception, and each entry is temporary.
* Hosted Renovate cannot reach the maintainer's registry, and the registry's
  address does not belong in a public repository.

## Considered Options

* pnpm at the registry's wait and Renovate one day above it
* The same longer wait in pnpm and in Renovate
* A longer wait in Renovate only
* A longer wait in pnpm only
* Keep three days and check every update against the registry by hand
* Point Renovate at the maintainer's registry
* Install locally from the public registry

## Decision Outcome

Chosen option: "pnpm at the registry's wait and Renovate one day above it",
because pnpm then only resolves versions that the registry serves, wherever it
runs, CI refuses any lockfile entry that is younger, and Renovate stops
proposing versions that are not served yet. These rules apply:

* **pnpm.** `minimumReleaseAge` in `pnpm-workspace.yaml` is 20160 minutes, 14
  days, the registry's wait. pnpm counts the age in minutes. It applies the
  wait when it picks a version, in `pnpm add`, `pnpm update` and a lockfile
  update. It also checks the age of every lockfile entry on every install,
  including `pnpm install --frozen-lockfile` in CI, so a lockfile with a
  younger entry cannot pass. The value is never set differently for a single
  command, because a lockfile resolved with another value can fail the check.
  `minimumReleaseAgeStrict` stays at its default, which is on once the age is
  set: turned off, pnpm adds violating versions to `minimumReleaseAgeExclude`
  by itself.
* **Renovate.** A `packageRules` entry in `renovate.json` for npm packages sets
  `minimumReleaseAge` to 15 days, in place of the three days of the recommended
  preset.
* **Why 15 in Renovate and 14 in pnpm.** pnpm cannot pass a lockfile that it
  did not resolve with the same wait, so its number is the registry's and no
  more. The margin of one day sits in Renovate, which decides when a pull
  request opens, so a version is not proposed before the registry serves it,
  even if the two count the time slightly differently. When the registry's wait
  changes, both numbers change with it.
* **Urgent fixes.** There is no exception built in. A fix that cannot wait can
  be added to pnpm's `minimumReleaseAgeExclude` for that package, with a
  comment, so that a lockfile update can take it. Until the maintainer's
  registry serves that version, a local install of `main` fails again, as in
  the context above. The entry is removed once the version is older than the
  wait.
* **ADR-0024.** This record replaces its rule on the delay before an update is
  proposed. ADR-0001 gives a changed record only one status,
  `superseded by ADR-0025`, and allows no other edit, so ADR-0024 gets that
  status, and its row in the index changes with it. Its other rules are not
  restated here and still apply as written there.

### Consequences

* Good, because a version that Renovate or pnpm picks after this is accepted is
  already served by the maintainer's registry, except one taken through the
  exclude list, and possibly a security update.
* Good, because CI's frozen install checks every lockfile entry, so nothing
  younger than the registry's wait reaches `main`, whenever it is merged.
* Good, because it needs no override and no pin of a single package.
* Bad, because every npm update waits 15 days before it is proposed. Whether
  Renovate's security pull requests skip that wait was not checked. If they do,
  pnpm's wait still stops their lockfile update until the version is old enough
  or excluded.
* Bad, because an urgent fix taken through the exclude list breaks local
  installs until the registry serves it.
* Bad, because the value is tied to the registry's wait, and nothing checks that
  it stays equal to it.
* Bad, because the registry may count its 14 days slightly differently, so an
  install within hours of an entry reaching 14 days can fail until the next
  day.
* Bad, because the registry can block a version for a reason other than its
  age, and no setting here sees that.

### Confirmation

By observation: the Renovate rule is confirmed with the first update that the
Dependency Dashboard holds back, and Renovate opens no pull request for an npm
version younger than 15 days and lists such updates on the Dependency Dashboard
as waiting. The pnpm rule is confirmed on every pull request, because CI's
`pnpm install --frozen-lockfile` fails on a lockfile entry younger than 14
days, and on the maintainer's machine with the same command. No test covers the
two settings; review of `pnpm-workspace.yaml` and `renovate.json` is the check.

## Pros and Cons of the Options

### pnpm at the registry's wait and Renovate one day above it

* Good, because pnpm applies the wait whenever it picks versions, which should
  include Renovate's lockfile updates, since Renovate runs pnpm in the
  repository. That covers the indirect dependencies that Renovate's own wait
  does not see.
* Good, because the check of every lockfile entry makes CI refuse a lockfile
  that the registry cannot serve.
* Good, because Renovate stops proposing ordinary updates that cannot be
  installed yet, with a margin for different counting.
* Bad, because there are two settings, one day apart, to keep in step.

### The same longer wait in pnpm and in Renovate

* Good, because there is one number to remember.
* Bad, because a lockfile resolved with the registry's shorter wait, for
  example right after the registry's wait is first met, fails pnpm's check
  until the extra day has passed, so merging depends on the calendar.

### A longer wait in Renovate only

* Good, because it is one setting, in the file that already configures Renovate.
* Bad, because pnpm would still pick young versions in a manual `pnpm add`, and
  whether Renovate applies its wait to lock file maintenance was not checked.

### A longer wait in pnpm only

* Good, because it covers every `pnpm add`, `pnpm update` and lockfile update,
  including the indirect dependencies.
* Bad, because Renovate still opens pull requests for versions that are too
  young, and pnpm then fails to update their lockfile.

### Keep three days and check every update against the registry by hand

* Good, because there is nothing to configure.
* Bad, because it relies on attention every time, and an automerged patch update
  already got through unnoticed.

### Point Renovate at the maintainer's registry

* Good, because Renovate would see the same versions as the maintainer.
* Bad, because the hosted app cannot reach a registry inside a company network.
* Bad, because the registry's address would sit in a public repository.

### Install locally from the public registry

* Good, because the maintainer's machine would see the same versions as CI.
* Bad, because the maintainer's machine may install only from the maintainer's
  registry, so this is not allowed there.

## More Information

* ADR-0024 holds the Renovate setup this record changes in one rule.
* pnpm's settings, `minimumReleaseAge` and `minimumReleaseAgeExclude`:
  <https://pnpm.io/settings>.
* Renovate's `minimumReleaseAge`:
  <https://docs.renovatebot.com/configuration-options/#minimumreleaseage>.
* Revisit this decision if the registry's wait changes, or if the repository
  stops depending on that registry.
