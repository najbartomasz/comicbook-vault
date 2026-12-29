---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Module boundaries

## Context and Problem Statement

A rule that exists only in a document is broken sooner or later. The rules of
ADR-0011 apply between libraries, which Nx sees, and between layer folders
inside a library, which it does not. What makes a broken rule fail?

## Considered Options

* Nx tags and eslint-plugin-boundaries
* Nx tags only: rejected, they cannot see folders inside a library.
* eslint-plugin-boundaries only: rejected, it does not know the tags and would
  repeat the project rules as folder patterns.

## Decision Outcome

Chosen option: "Nx tags and eslint-plugin-boundaries", because each tool checks
what the other cannot see.

* **Between libraries.** Every library has one `side`, one `scope` and one
  `feature` tag. A side imports itself and `common`, and `common` only itself. A
  feature imports itself and the shared scopes. Apps may import everything.
* **Between layers.** `domain` imports only `domain`. `application` imports
  `domain`. `infrastructure` imports `domain`, `application` and
  `infrastructure`. `presentation` imports `application` and `presentation`, and
  the domain types of `common/core/types`. Another layer is reached only through
  its `index.ts`.
* **Packages.** `domain` and `application` import no packages and no Node.js
  modules. `presentation` imports only Angular, without its HTTP client, and
  only `RouterLink` from the router. No side uses the framework of another, and
  `common` uses neither a framework nor the database.
* **Specs.** They may import any package that their side allows.
* **Where.** The rules are in `eslint/`. The canary tests lint small examples
  with the same rules, so a rule that stops working fails a test. A new side,
  layer or rule gets a canary.
* **Consistency.** A test in `tools/archkit` checks what lint cannot see: the
  tags, aliases and layer folders of every library.

### Consequences

* Good, because a broken boundary cannot be merged.
* Bad, because two tools have to be configured and understood.
* Bad, because the canary tests are slow.
