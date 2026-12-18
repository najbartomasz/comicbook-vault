---
status: accepted
date: 2026-12-18
decision-makers: Tomasz Najbar
---

# Architecture decision records with editorial edits

## Context and Problem Statement

[ADR-0001](0001-architecture-decision-records.md) says that an accepted ADR
changes only in its status line. Over time a record can point to something that
no longer exists, such as a file that was deleted. Leaving the reference is
misleading to a reader, and rewriting the text silently would break the trust
that the rule exists to protect.

How can a record stay true without letting its reasons be rewritten?

## Decision Drivers

* Past decisions must stay trustworthy, so their reasons are not rewritten.
* A reference to something that no longer exists misleads the reader.
* A change to a record must be easy to see and to review.

## Considered Options

* Status-line-only edits, as in ADR-0001
* Editorial edits in a commit of their own
* Any edit, with git history as the record

## Decision Outcome

Chosen option: "Editorial edits in a commit of their own", because it fixes
references that no longer hold, and a reviewer can see in one commit that no
decision changed. These rules apply, and they replace those of ADR-0001:

* **Format.** A decision is a MADR 4.0.0 file in `docs/adr/`, written from
  `docs/adr/template.md`.
* **Names.** A title is a short noun phrase, such as "Commit message
  convention", not an instruction such as "Use pnpm". A file is named
  `NNNN-kebab-title.md`: a four-digit number counted up from `0001`, then the
  title in lower case with the words joined by hyphens.
* **Status.** A record starts as `proposed` and becomes `accepted` when the
  decision is made.
* **Accepted ADRs are immutable, except for editorial edits.** To change a
  decision, write a new ADR with `status: accepted`. The old ADR then gets
  `status: superseded by ADR-NNNN`, and its row in the index changes with it.
  An editorial edit changes no decision, option, consequence or reason. It may
  remove or correct a reference to something that no longer exists, remove a
  clause or sentence whose only subject is that thing, or reword a sentence so
  that it keeps its content without the reference. In a superseded ADR it may
  also remove a rule that the superseding ADR dropped because its subject no
  longer exists. It may fix a typo or a broken link. It goes in a commit of its
  own, with the type `docs(adr)` and a body that says it is editorial.
* **Escalation.** A decision made in the `design.md` of an OpenSpec change must
  become an ADR when it is cross-cutting, hard to reverse, or adds or removes
  a dependency. Any other decision stays in that change's design or specs.
* **Index.** `docs/adr/README.md` lists every record with its status and date.

### Consequences

* Good, because a record's references stay true.
* Good, because the immutable rule keeps its meaning: no reason is rewritten.
* Good, because an editorial commit is easy to review on its own.
* Bad, because "editorial" is a judgment call, and a reviewer must read the
  diff to be sure that no reason changed.
* Bad, because superseded records stay in the folder, and the index is kept up
  to date by hand.

### Confirmation

By review: the diff of `docs/adr/` in an editorial commit shows only
references and typos. The `/write-adr` skill runs `tools/new-adr.mjs`, and the
script's tests keep the new file and its index row in the shape that the
template and the index define. A `git diff` of `docs/adr/` shows whether the
index has a row for every record.

## More Information

* This record supersedes [ADR-0001](0001-architecture-decision-records.md),
  which gets only the status `superseded by ADR-0028`, and the editorial edits
  that this record allows.
* MADR: <https://adr.github.io/madr/>. `docs/adr/template.md` is its full
  template, trimmed to three front-matter fields and wrapped at 80 columns.
* The `/write-adr <title>` skill (`.claude/skills/write-adr/`) runs
  `tools/new-adr.mjs`, which copies the template, numbers the file and adds
  the index row. Neither adds rules; this ADR is the rule set.
