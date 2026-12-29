---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Lint and format

## Context and Problem Statement

Style and common mistakes should not be discussed in review. Formatting changes
only the layout, and linting finds likely bugs, so the two must not disagree.
Which tools do each?

## Considered Options

* ESLint with Prettier
* Biome: rejected, it covers only a part of the rules that we use, and the lint
  rules of Nx need ESLint.
* Oxlint with Oxfmt: rejected, they have fewer rules, and the lint rules of Nx
  need ESLint.

## Decision Outcome

Chosen option: "ESLint with Prettier", because typescript-eslint has rules that
use types, and Nx supports both tools.

* **One config.** `eslint.config.mjs` at the root is the only lint config. It
  may import helpers from `eslint/`.
* **Rules.** The strict, type-checked rules of typescript-eslint are the base.
  Rules for a framework or tool are added together with the first files they
  apply to.
* **Exceptions.** A rule that is turned off or relaxed has a comment that says
  why.
* **Formatting.** Prettier formats code. ESLint reports no layout problems.
* **Markdown.** markdownlint checks only the line length. Prettier ignores
  Markdown, because it would rewrite accepted records.

### Consequences

* Good, because rules that use types find mistakes that the compiler misses.
* Good, because the two tools never disagree.
* Bad, because rules that use types are slow.
* Bad, because long lines in Markdown are fixed by hand.
