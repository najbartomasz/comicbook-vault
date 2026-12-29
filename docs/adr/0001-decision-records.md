---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Decision records

## Context and Problem Statement

The reasons behind decisions are easily lost in chats and commit messages.
People and AI agents need one place to find them. How are decisions recorded,
and how may a record change?

## Considered Options

* MADR
* Nygard's template: rejected, it has no place for the considered options.
* Y-statements: rejected, one sentence leaves little room for reasons.

## Decision Outcome

Chosen option: "MADR", because it is plain Markdown and asks for the options
that were considered.

* **Files.** `docs/adr/NNNN-kebab-title.md`, numbered up from `0001`, written
  from `docs/adr/template.md`. The title is a short noun phrase.
* **Content.** A record holds a decision and its reason. Details that change,
  such as versions and lists, stay in the files that configure them.
* **Status.** `proposed`, then `accepted`. A proposed record may be edited
  freely. `date` is the day the decision or its status last changed. Editorial
  edits keep it.
* **Accepted records.** A decision is changed by a new record, not by rewriting
  the old one. If the new record replaces the old one, the old one gets
  `status: superseded by ADR-NNNN`. If it changes only a part, it names that
  part, and the old one stays `accepted` and links to it under "More
  Information".
* **Editorial edits.** Fixes that change no decision or reason, such as typos
  and dead references, are allowed. The pull request says they are editorial.
* **When to write one.** For a decision that is cross-cutting or hard to
  reverse, or that adds, replaces or removes a tool or framework. Other
  decisions need no record.
* **Index.** `docs/adr/README.md` lists every record with its status and date.

### Consequences

* Good, because a part of a decision can change without restating the rest.
* Bad, because a reader of a partly changed record has to follow its link.
* Bad, because only review shows whether an edit changed a decision.
