# AGENTS.md

## Purpose

comicbook-vault tracks and catalogs a personal comic book collection.
It is also a place to practice spec-driven development, ADRs and TDD.

## Status

Bootstrapping. Follow `docs/bootstrap-plan.md` in order.

## Never

- Commit secrets.
- Commit files under `data/`.

## Decisions

Decisions live in `docs/adr/`, and the rules for writing them are in
`docs/adr/0001-architecture-decision-records.md`. Accepted ADRs are never
edited, except for the status line when a new ADR supersedes them.
Create every ADR with `tools/new-adr.mjs`. A proposed ADR may be edited by
hand until it is accepted.

## Commits

Follow `docs/adr/0002-commit-message-convention.md`:

- The header is `type(scope): description`. The type is one of those the
  ADR lists. The scope is required. The description has at most 50
  characters.
- The body is required. It says what changed and why, and it is wrapped at
  72 columns.
- The scope is one of the computed list in `commitlint.config.ts`: the fixed
  scopes plus a `<scope>-<feature>` for every library under `libs/`.
