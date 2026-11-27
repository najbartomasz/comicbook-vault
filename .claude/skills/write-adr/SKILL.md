---
name: write-adr
description: Scaffold a numbered ADR in docs/adr from the template and add its row to the index. Use when asked to record or write a new architecture decision. Takes a short title.
argument-hint: <short title>
allowed-tools: Bash(node tools/new-adr.mjs *)
disallowed-tools: Write Edit
---

Scaffold a new architecture decision record titled "$ARGUMENTS".

This skill only creates the file and the index row, and `tools/new-adr.mjs`
does that, so the format is the same every time. The decision itself is
written by hand in the conversation, so don't invent any of it. The rules for
ADRs live in `docs/adr/0001-architecture-decision-records.md`; this skill
follows them and adds none.

1. If the title is empty, ask for one and stop. Read the **Names** rule in
   ADR-0001; if the title doesn't follow it, suggest one that does and wait
   for an answer before going on.
2. From the repository root, run `node tools/new-adr.mjs '<title>'`, with the
   title in single quotes (write a single quote inside it as `'\''`). If the
   script fails, show its message and stop. Never create or edit a file by
   hand.
3. Say which file the script created, then stop.
