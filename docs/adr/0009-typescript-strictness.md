---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# TypeScript strictness

## Context and Problem Statement

Loosening the compiler later is cheap, and tightening it means fixing every
file. Web, api and common code also need different libraries and decorator
settings. How strict is TypeScript, and where is that set?

## Considered Options

* Strict flags in a base config, with one overlay per side
* `strict` only: rejected, it misses mistakes such as unchecked indexed access.
* One config for all: rejected, web code could then use Node.js globals.

## Decision Outcome

Chosen option: "Strict flags in a base config, with one overlay per side",
because every project is equally strict and sees only what its side offers.

* **Base.** `tsconfig.base.json` turns on `strict` and the stricter flags beyond
  it. A project does not loosen them. Loosening one for everybody needs a new
  record.
* **Overlays.** `tsconfig.web.json`, `tsconfig.api.json` and
  `tsconfig.common.json` add what a side needs. Each project extends the overlay
  of its side. Only a project that belongs to no side extends the base.
* **Common code.** Its overlay has no Node.js and no DOM types, because the code
  runs on both sides.
* **`skipLibCheck`.** It is on, because the type declarations of some
  dependencies do not pass the strict flags. Our own code is still checked in
  full.
* **Check.** The `typecheck` target of each project checks its code and its
  specs.

### Consequences

* Good, because many mistakes fail the build instead of the running app.
* Bad, because strict code is longer.
* Bad, because broken type declarations of a dependency are not reported.
