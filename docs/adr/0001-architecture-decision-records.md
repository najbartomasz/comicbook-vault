---
status: superseded by ADR-0028
date: 2026-11-26
decision-makers: Tomasz Najbar
---

# Architecture decision records

## Context and Problem Statement

comicbook-vault is a learning project, and the reasons behind its decisions are
part of what it is meant to teach. Decisions about structure, tools and
dependencies are made all the time, and their reasons are easily lost in chat
logs and commit messages. People and AI agents both work in this repository and
need one place to find out why things are the way they are.

Which format should decisions be recorded in, and which rules keep that record
trustworthy?

## Decision Drivers

* Reasons should be written down while they are fresh, which means a record has
  to be quick to write.
* The record should live in the repository as plain Markdown, versioned with
  the code, without any extra tool.
* Past decisions must stay trustworthy, so they are not silently rewritten.
* Writing down the options that were not chosen is a habit this project wants
  to practice.
* It must be clear which decisions deserve a record and which stay in the notes
  of a change.

## Considered Options

* MADR 4
* Michael Nygard's template
* Y-statements

## Decision Outcome

Chosen option: "MADR 4", because it is plain Markdown, it asks for the options
that were considered and their trade-offs, and its template explains every
section, which helps while learning. These rules apply:

* **Format.** A decision is a MADR 4.0.0 file in `docs/adr/`, written from
  `docs/adr/template.md`.
* **Names.** A title is a short noun phrase, such as "Commit message
  convention", not an instruction such as "Use pnpm". A file is named
  `NNNN-kebab-title.md`: a four-digit number counted up from `0001`, then the
  title in lower case with the words joined by hyphens.
* **Status.** A record starts as `proposed` and becomes `accepted` when the
  decision is made.
* **Accepted ADRs are immutable.** To change a decision, write a new ADR with
  `status: accepted`. The old ADR then gets `status: superseded by ADR-NNNN`.
  That status line is the only edit allowed in an accepted ADR, and its row in
  the index changes with it.
* **Escalation.** A decision made in the `design.md` of an OpenSpec change must
  become an ADR when it is cross-cutting, hard to reverse, or adds or removes
  a dependency. Any other decision stays in that change's design or specs.
* **Index.** `docs/adr/README.md` lists every record with its status and date.
* **The bootstrap plan.** `docs/bootstrap-plan.md` records how the repository is
  bootstrapped. It still orders the bootstrap work, but wherever an ADR exists,
  the ADR is authoritative. Once the bootstrap is done, the plan is history
  only.

### Consequences

* Good, because the reasons for a decision stay next to the code and have the
  same shape every time.
* Good, because accepted records never change, so the history can be trusted.
* Bad, because writing a record takes time, and a small decision can feel heavy
  in a template with this many sections.
* Bad, because the escalation rule is a judgment call: a decision that should
  have become an ADR can be missed.
* Bad, because superseded records stay in the folder, and the index is kept up
  to date by hand.

### Confirmation

By review, with one exception: the shape of a new record is generated, not
reviewed. The `/write-adr` skill runs `tools/new-adr.mjs`, and the script's
tests keep the new file and its index row in the shape that the template and
the index define. The rules themselves had no automated check when this was
accepted: a `git diff` of `docs/adr/` shows whether an accepted ADR changed
only in its `status:` line, and the index shows whether every record has a
row.

## Pros and Cons of the Options

### MADR 4

Markdown Architectural Decision Records, version 4.0.0: a template with
sections for the context, the decision drivers, the considered options, the
outcome and its consequences, and how to confirm it.

* Good, because the options and their trade-offs are written down, which is the
  habit this project wants to practice.
* Good, because it is plain Markdown, with the status and date in front matter
  that tools can read.
* Good, because the template explains every section.
* Bad, because the full template is longer than a small decision needs.
  Optional sections can be removed.

### Michael Nygard's template

The original format, from the 2011 article "Documenting Architecture
Decisions": a title, a status, the context, the decision and its consequences.

* Good, because it is very short and quick to write.
* Good, because it is the original ADR format and widely understood.
* Bad, because it has no place for the options that were considered.
* Bad, because the status is a heading in the text, not metadata that a tool
  can read.

### Y-statements

One sentence per decision, as described in the 2013 article "Sustainable
Architectural Design Decisions": "In the context of ..., facing ..., we decided
for ... and neglected ..., to achieve ..., accepting that ...".

* Good, because a whole decision fits in one sentence that is easy to scan.
* Good, because it names the options that were neglected and the downside that
  was accepted.
* Bad, because one sentence leaves little room for the reasoning.
* Bad, because it is a sentence form, not a file format: it says nothing about
  status, file names or an index, so those would still have to be invented.

## More Information

* MADR: <https://adr.github.io/madr/>. `docs/adr/template.md` is its full
  template, trimmed to three front-matter fields and wrapped at 80 columns.
* "Documenting Architecture Decisions":
  <https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions>.
* "Sustainable Architectural Design Decisions":
  <https://www.infoq.com/articles/sustainable-architectural-design-decisions>.
* The `/write-adr <title>` skill (`.claude/skills/write-adr/`) runs
  `tools/new-adr.mjs`, which copies the template, numbers the file and adds
  the index row. Neither adds rules; this ADR is the rule set.
* Revisit this decision if records stop being written because they feel too
  heavy, or if the hand-kept index stops being reliable.
