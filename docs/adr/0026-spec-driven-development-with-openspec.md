---
status: accepted
date: 2026-12-18
decision-makers: Tomasz Najbar
---

# Spec-driven development with OpenSpec

## Context and Problem Statement

The repository practices spec-driven development, so a feature starts as a
written change (proposal, specs, design, tasks) that is reviewed before any
code. OpenSpec provides that flow as a command line tool and as skills for AI
coding agents. We need to decide how it is installed, where its skills live,
what it may send over the network, how its context is kept in line with the
ADRs, and when the practice starts.

## Considered Options

* OpenSpec as a pinned dev dependency, with skills generated on install
* OpenSpec as a pinned dev dependency, with the generated skills committed
* OpenSpec installed globally on each machine

## Decision Outcome

Chosen option: "OpenSpec as a pinned dev dependency, with skills generated on
install", because the skills then always match the pinned CLI, and the repo
holds no generated copies or symlinks that behave differently on Linux and
Windows. These rules apply:

* **Pinned, run through a wrapper.** OpenSpec is a dev dependency, never
  installed globally. It is run as `pnpm openspec`, a script that starts the
  pinned CLI through `tools/openspec.mjs`. The wrapper sets
  `OPENSPEC_TELEMETRY` to `0` for that one command, which also stops the
  registry check, because the only other opt-out is a per-user global config,
  and nothing is set globally on the machine.
* **Skills only.** OpenSpec installs skills, invoked as `/openspec-propose`
  and so on, and no slash commands. They are written to `.agents/skills/`,
  the tool-neutral folder, and mirrored into `.claude/skills/`. OpenSpec
  makes links on Linux and macOS and plain copies on Windows.
* **Generated on install.** The `prepare` script runs `openspec init` with
  the tool, scope and profile flags on every `pnpm install`, so a fresh clone
  has the skills after installing. The generated paths are git-ignored and
  never edited. `init --scope project` and `skillsScope: project` in the
  config keep the skills in the repository folders and out of the home
  folder.
* **Committed.** The `openspec/` folder: `config.yaml`, `specs/` and
  `changes/`, which have `.gitkeep` files while they are empty.
* **The config is a digest.** `openspec/config.yaml` holds checkable
  constraints taken from the accepted ADRs, each citing its ADR, and rules per
  artifact. Rationale stays in the ADRs. A change that needs an ADR also
  updates the config.
* **Escalation.** The rule of ADR-0001 applies in every change, with a task
  to write the ADR.
* **CI.** The `openspec` job runs `pnpm openspec validate --all --strict`
  and is a required check. This adds `openspec` to the required checks of
  ADR-0021 and to the jobs of ADR-0022.
* **From the first feature.** Every feature goes through OpenSpec. The
  accepted consequence is that the bootstrap itself is not spec-driven.

### Consequences

* Good, because the skills always match the CLI version in `package.json`,
  and an OpenSpec upgrade needs no regenerate-and-commit step.
* Good, because nothing generated is committed, so no link or copy differs
  between systems.
* Good, because telemetry is off for every contributor without a global
  setting.
* Bad, because `pnpm install` runs `openspec init` each time, also in CI.
* Bad, because the skills are not in git, so a change in them cannot be
  reviewed in a pull request.
* Bad, because a run that bypasses `pnpm openspec`, such as
  `pnpm exec openspec`, sends telemetry unless the machine opts out.

### Confirmation

`pnpm openspec validate --all --strict` runs in CI. The wrapper's spec in
`tools/` checks that telemetry is off and that the pinned CLI is the one run.
