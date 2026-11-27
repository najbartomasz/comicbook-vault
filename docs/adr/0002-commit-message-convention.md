---
status: accepted
date: 2026-11-27
decision-makers: Tomasz Najbar
---

# Commit message convention

## Context and Problem Statement

The commit history is the project's learning log, so every commit has to
explain itself. On `main`, each pull request lands as a single squash commit,
and `nx release` derives the versions and the changelog from the commit types.
A commit message is therefore read by a tool as well as by people.

Which format should commit messages follow, and how strict should it be?

## Decision Drivers

* A commit should say what changed and why, because the history is where the
  project's reasoning is read back.
* `nx release` reads the commit type, so the header has to follow a format that
  tools can parse.
* A squash merge turns a pull request into one commit, so the pull request's
  title and description need the same rules as a commit message.

## Considered Options

* Plain Conventional Commits
* Conventional Commits, tightened
* Free-form messages

## Decision Outcome

Chosen option: "Conventional Commits, tightened", because it keeps the header
format that `nx release` reads and makes the body mandatory, so every commit
explains itself. These rules apply:

* **Header.** `type(scope)!: description`, as in Conventional Commits 1.0.0.
  The type is one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`,
  `test`, `build`, `ci`, `chore` and `revert`. The scope is required and comes
  from the computed scope enum (ADR-0016).
* **Description.** At most 50 characters, in the imperative mood ("add", not
  "added"), starting lower-case and without a trailing period.
* **Body.** Required, after one blank line. It says what changed and why, not
  how, because the diff already shows how. It is wrapped at 72 columns.
* **Footers.** In git trailer format after one blank line, and only these two:
  `Refs: ADR-NNNN`, which points to an ADR that already exists, and
  `BREAKING CHANGE: …`. A `!` before the colon marks a breaking change and
  requires a `BREAKING CHANGE` footer.
* **Squash merges.** The pull request title is the header and the pull request
  description is the body, so both obey the same rules.
* **From the first commit.** The convention applies from the first commit.
  Tooling enforces it from phase 6 of the bootstrap plan, but every earlier
  commit already complies.

### Consequences

* Good, because every commit, and every squash-merged pull request, explains
  what changed and why.
* Good, because the commit types stay the ones that `nx release` reads.
* Bad, because even a small change needs a body, so a message takes longer to
  write.
* Bad, because the rules are stricter than the commitlint preset, so the
  commitlint configuration has to be written to match this ADR and kept in
  step with it.

### Confirmation

When this ADR was accepted, nothing checked the rules automatically: they were
applied by hand, with `.gitmessage` as a reminder, and checked in review. From
phase 6 of the bootstrap plan, commitlint checks every message (its rules are
added in C51), and from phase 7 a CI job (C56) checks the title and description
of a pull request and every commit on its branch.

## Pros and Cons of the Options

### Plain Conventional Commits

Conventional Commits 1.0.0 with the `@commitlint/config-conventional` preset:
the body is optional and the header can be up to 100 characters long.

* Good, because it is the standard preset, so it needs no rules of our own.
* Good, because it keeps the header format that `nx release` reads.
* Bad, because an optional body lets a commit explain nothing.
* Bad, because a header of up to 100 characters is hard to scan in a one-line
  view of the history.

### Conventional Commits, tightened

Conventional Commits 1.0.0 with a required scope, a description of at most 50
characters, a required body wrapped at 72 columns, and two kinds of footer.

* Good, because every commit explains what changed and why.
* Good, because a short header is easy to scan in a one-line view of the
  history.
* Good, because one set of rules covers commits and squash-merged pull
  requests.
* Bad, because even a small change needs a body.
* Bad, because the commitlint configuration has to be written to match, and
  kept in step with this ADR.

### Free-form messages

No rules: the author decides what a message says.

* Good, because there is nothing to learn or to enforce, and a message is quick
  to write.
* Bad, because nothing makes a commit explain itself, so the history is only as
  good as each author's habits.
* Bad, because `nx release` cannot derive versions or a changelog from messages
  that have no types.

## More Information

* Conventional Commits 1.0.0: <https://www.conventionalcommits.org/en/v1.0.0/>.
