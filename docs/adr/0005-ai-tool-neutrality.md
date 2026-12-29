---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# AI tool neutrality

## Context and Problem Statement

Each AI coding tool reads its guidance from its own files, and the maintainer
may change tools. Where does the guidance live, so that no tool is required?

## Considered Options

* `AGENTS.md` as the one guide
* One guide per tool: rejected, the copies drift apart.
* `CLAUDE.md` as the guide: rejected, it belongs to one tool.

## Decision Outcome

Chosen option: "`AGENTS.md` as the one guide", because many tools read it, and
one file cannot drift from itself.

* **One guide.** Rules for agents are in `AGENTS.md`. `CLAUDE.md` only imports
  it.
* **Tool folders.** A folder such as `.claude/` holds wiring for its tool and no
  rules. A skill in it may call a script, but it decides nothing.
* **MCP servers.** `.mcp.json` configures them for every tool that reads it.
  Each server is a pinned dev dependency that is started with `node`, so it
  needs no global install and works on every system.

### Consequences

* Good, because there is one place to read and change the rules.
* Good, because changing tools needs no rewrite of the guidance.
* Bad, because an upgrade of an MCP server can move the file that `.mcp.json`
  starts.
