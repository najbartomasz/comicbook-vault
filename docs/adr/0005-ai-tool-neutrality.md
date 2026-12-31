---
status: accepted
date: 2026-12-31
decision-makers: Tomasz Najbar
---

# AI tool neutrality

## Context and Problem Statement

Each AI coding tool reads its guidance from its own files, and the maintainer
may change tools. Where does the guidance live, so that no tool is required?

An agent can also forget or misread a written rule, while a tool's permission
settings apply every time. Which rules belong in those settings?

## Considered Options

* `AGENTS.md` as the one guide, with guardrails in each tool's settings
* One guide per tool: rejected, the copies drift apart.
* `CLAUDE.md` as the guide: rejected, it belongs to one tool.
* Written rules only: rejected, nothing enforces them.
* Every rule both in `AGENTS.md` and in each tool's settings: rejected, the
  copies drift apart.

## Decision Outcome

Chosen option: "`AGENTS.md` as the one guide, with guardrails in each tool's
settings", because many tools read `AGENTS.md`, one file cannot drift from
itself, and settings apply even when an agent forgets a rule.

* **One guide.** `AGENTS.md` holds what an agent needs in order to act, such as
  the handover steps. A rule that the settings fully enforce need not be
  repeated there. `CLAUDE.md` only imports it.
* **Guardrails.** Each tool's folder or settings file may configure guardrails
  that block or prompt for commands, file access and edits. Before another tool
  is used in this repository, it gets equivalent guardrails.
* **Tool folders.** Apart from guardrails, a folder such as `.claude/` holds
  only wiring for its tool. A skill in it may call a script, but it decides
  nothing.
* **MCP servers.** `.mcp.json` configures them for every tool that reads it.
  Each server is either a pinned dev dependency that is started with `node`, or
  a server hosted by the vendor of a service that the project uses. Neither
  needs a global install, and both work on every system.

### Consequences

* Good, because there is one place to read and change the guidance.
* Good, because changing tools needs no rewrite of the guidance.
* Good, because guardrails do not depend on the agent remembering them.
* Bad, because a new tool needs its settings before its first use.
* Bad, because guardrails match the text of a command, so they stop mistakes
  rather than a determined bypass.
* Bad, because while only one tool is configured, its settings are the only
  full list of the guardrails.
* Bad, because an upgrade of an MCP server can move the file that `.mcp.json`
  starts.
* Bad, because a hosted server cannot be pinned, so its tools can change without
  a commit.

## More Information

* 2026-12-31: Tool folders may now hold guardrails. Before, they held no rules,
  but a written rule alone can be forgotten or misread.
* 2026-12-31: A vendor-hosted server is now allowed. Before, every server was a
  pinned dev dependency, which the SonarQube server is not.
