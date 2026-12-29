---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Spec-driven development

## Context and Problem Statement

A feature that starts as code is reviewed too late to change its direction. The
project practices writing the specification first. Which tool guides that, and
how is it set up?

## Considered Options

* OpenSpec, with its skills generated on install
* OpenSpec, with its skills committed: rejected, they can differ from the
  installed version, and links behave differently on Windows.
* OpenSpec, installed globally: rejected, every machine could run another
  version.

## Decision Outcome

Chosen option: "OpenSpec, with its skills generated on install", because the
skills then always match the pinned version.

* **Features.** Every feature starts as an OpenSpec change, which the maintainer
  reviews before any code is written.
* **Running it.** OpenSpec is a dev dependency and is run as `pnpm openspec`,
  which turns its telemetry off.
* **Skills.** `pnpm install` generates them. They are ignored by git and never
  edited.
* **Config.** `openspec/config.yaml` holds short constraints that name their
  record. The reasons stay in the records, and a new record updates the config
  in the same change.
* **Check.** CI validates the `openspec/` folder.

### Consequences

* Good, because the direction of a feature is agreed before code exists.
* Bad, because a change in the generated skills is not seen in a pull request.
* Bad, because running the CLI without the script can send telemetry.
