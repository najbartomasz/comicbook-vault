---
name: write-adr
description: Create a numbered ADR in docs/adr from the decision text agreed in the conversation, in the template's sections, and add its row to the index. Use after the decision has been discussed and the user asks to record it. Takes a short title.
argument-hint: <short title>
allowed-tools: Bash(node tools/new-adr.mjs *)
disallowed-tools: Write Edit
---

Create a new architecture decision record titled "$ARGUMENTS" from the text
agreed in this conversation.

`tools/new-adr.mjs` builds the file, so the format is the same every time: it
numbers the file, fills the template's sections, drops the optional sections
that are not given and adds the row to the index. This skill only passes it the
text. Never create or edit a file by hand, and never invent any of the
decision: every word must come from what the user and you settled in the
conversation. The rules for ADRs live in
`docs/adr/0001-decision-records.md`; this
skill follows them and adds none.

1. If the title is empty, ask for one and stop. Read the **Files** rule in
   ADR-0001; if the title doesn't follow it, suggest one that does and wait
   for an answer before going on.
2. Check that the conversation settled the four things every ADR needs: who
   decided, the context and problem, the considered options and the outcome.
   If one is missing, say which and stop; don't fill it in yourself.
3. Write the text as one JSON object, one string per section, and give it to
   the script on standard input through a quoted here-document, so the shell
   changes nothing in it:

   ```bash
   node tools/new-adr.mjs 'Title' --stdin <<'JSON'
   { "decisionMakers": "...", "context": "...", ... }
   JSON
   ```

   Write a single quote inside the title as `'\''`. Each string is Markdown,
   wrapped at 80 columns, without the section's own heading, and uses `\n`
   for line breaks and `\"` for quotes. The keys, with the template section
   each goes under:

   | Key | Section | Needed |
   | --- | --- | --- |
   | `decisionMakers` | `decision-makers:` in the front matter, a plain list of names | yes |
   | `context` | Context and Problem Statement | yes |
   | `decisionDrivers` | Decision Drivers | no |
   | `consideredOptions` | Considered Options | yes |
   | `decisionOutcome` | Decision Outcome | yes |
   | `consequences` | Consequences, under Decision Outcome | no |
   | `confirmation` | Confirmation, under Decision Outcome | no |
   | `prosAndCons` | Pros and Cons of the Options, with a `###` heading per option | no |
   | `moreInformation` | More Information | no |

   Leave out an optional key rather than writing filler. `decisionOutcome`
   starts with `Chosen option: "<a considered option>"`. The script refuses
   an unknown key, an empty text, a missing required key and a record that
   does not have the shape of MADR, and says why.
4. If the script fails, show its message. When the cause is the text (a key or
   a string it rejects, or malformed JSON), fix the text and run it once more;
   for any other cause stop. Never work around it by writing a file.
5. Say which file the script created. The ADR starts as `proposed`: tell the
   user that they accept it by changing the `status:` and `date:` lines in the
   file and the Status and Date columns of its row in `docs/adr/README.md`.
   Then stop.
