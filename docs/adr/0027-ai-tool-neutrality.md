---
status: accepted
date: 2026-12-18
decision-makers: Tomasz Najbar
---

# AI tool neutrality

## Context and Problem Statement

AI coding agents read project guidance from tool-specific places: Claude Code
from `CLAUDE.md` and `.claude/`, others from `AGENTS.md` and `.agents/`. The
maintainer may change tools, and VS Code with Copilot reads some of the same
files. We need to decide where guidance lives, so that no tool is required and
nothing that matters exists in only one tool's folder.

## Considered Options

* `AGENTS.md` as the one guide, with tool folders holding no rules
* One guide per tool, such as `CLAUDE.md` and Copilot instructions
* `CLAUDE.md` as the guide

## Decision Outcome

Chosen option: "`AGENTS.md` as the one guide, with tool folders holding no
rules", because one file cannot drift from itself, and a new tool needs no
copy of the rules. These rules apply:

* **AGENTS.md is canonical.** `CLAUDE.md` contains only `@AGENTS.md`.
* **Nothing normative in `.claude/`.** The folder holds only tool wiring,
  such as the `write-adr` skill, which passes text to a script in `tools/`
  and decides nothing. This holds from the first file in it.
* **Skills in the neutral folder.** The OpenSpec skills live in
  `.agents/skills/`, and `.claude/skills/` only mirrors them, as ADR-0026
  describes.
* **One MCP file.** `.mcp.json` at the repository root configures the Nx,
  Angular CLI and Playwright servers, and Claude Code and VS Code both read
  it, so there is no `.vscode/mcp.json`.
* **MCP servers are pinned and portable.** Each server is a dev dependency,
  not `@latest`, and `.mcp.json` starts it with `node` and the path of its
  file in `node_modules`, so the same file works on every system and needs no
  `cmd` or `pnpm` shim.

### Consequences

* Good, because there is one place to read and change the rules.
* Good, because switching tools needs no rewrite of the guidance.
* Good, because the MCP configuration is the same on Linux and Windows.
* Bad, because a tool feature that has no `AGENTS.md` equivalent, such as a
  hook, cannot hold a rule and can only enforce one that is already written.
* Bad, because the server paths in `.mcp.json` depend on where the packages
  put their files, and a major upgrade of one can move it.
