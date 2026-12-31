---
status: accepted
date: 2026-12-31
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

For changing an accepted record:

* Edit it in place, together with the code and configuration it affects
* Always write a new record: rejected, a small change would need a second
  record, and readers would have to combine the two.

## Decision Outcome

Chosen option: "MADR", because it is plain Markdown and asks for the options
that were considered. Accepted records are edited in place, because the record
and the code then change together. A new record is written only when existing
code is not to be migrated, or when it fully replaces the old record.

* **Files.** `docs/adr/NNNN-kebab-title.md`, numbered up from `0001`, written
  from `docs/adr/template.md`. The title is a short noun phrase.
* **Content.** A record holds a decision and its reason. Details that change,
  such as versions and lists, stay in the files that configure them.
* **Status.** `proposed`, then `accepted`. A proposed record may be edited
  freely. `date` is the day the decision or its status last changed. Editorial
  edits keep it.
* **Accepted records.** A record may be edited in place to change its decision.
  An agent proposes the change and edits only after the maintainer agrees. The
  code, the configuration, `AGENTS.md`, `openspec/config.yaml` and the other
  records that the change affects are updated with it, never left for later or
  left inaccurate.
* **Change notes.** Each changed decision gets a dated line under "More
  Information" that says what it was before and why it changed.
* **New rule for new code.** When a change is so large that the existing code is
  not to be migrated, a new record is written instead. Its rule applies to new
  code only, and it names the code that still follows the old record. The old
  record stays `accepted` for that code and links to the new one under "More
  Information".
* **Superseding.** A record that a new one fully replaces gets
  `status: superseded by ADR-NNNN`.
* **Editorial edits.** Fixes that change no decision or reason, such as typos
  and dead references, are allowed. The pull request says they are editorial.
* **When to write one.** For a decision that is cross-cutting or hard to
  reverse, or that adds, replaces or removes a tool or framework. Other
  decisions need no record.
* **Index.** `docs/adr/README.md` lists every record with its status and date.

### Consequences

* Good, because an accepted record and the code it governs stay in line.
* Good, because a small change needs no second record.
* Bad, because a change to a record can bring a lot of code changes with it.
* Bad, because two rules apply side by side while some code follows an old
  record.
* Bad, because only review shows whether an edit changed a decision.
* Bad, because the full old text of an edited record is only in the git history.
* Bad, because a `Refs:` footer of an older commit can point to text that has
  since changed.

## More Information

* 2026-12-31: Accepted records may now be edited. Before, only a new record
  could change them, so a small change needed a second record that readers had
  to combine with the first.
