---
status: accepted
date: 2026-12-15
decision-makers: Tomasz Najbar
---

# Commit tooling and hooks

## Context and Problem Statement

ADR-0002 sets the commit message rules and says that tooling should enforce
them. Nothing could stop a bad message, a badly formatted file or a committed
secret before it reached the public repository.

Which tools enforce the convention, where do they run, and what happens when
they are skipped?

## Decision Drivers

* Every rule that a tool can check is checked by a tool.
* A new feature must not need a manual edit to become a valid scope.
* Hooks have to run on Linux and on Windows.
* Hooks can be skipped with `--no-verify`, so something else has to check again.

## Considered Options

* commitlint with computed scopes, Husky and gitleaks
* The same with Lefthook in place of Husky and lint-staged
* commitlint with a hand-written or free-form scope list
* No hooks, checks in CI only

## Decision Outcome

Chosen option: "commitlint with computed scopes, Husky and gitleaks", because it
enforces ADR-0002 at commit time with plain scripts that anyone can read. These
rules apply:

* **Scopes.** The scope enum is computed from the workspace: one
  `<scope>-<feature>` for every `libs/<side>/<scope>/<feature>` folder,
  deduplicated across sides, plus a fixed list of extras. A hand-written or
  free-form list was rejected, because it allows typos or goes stale whenever a
  feature is added.
* **commitlint.** A `.ts` config extends the conventional preset and applies the
  rules of ADR-0002 that a tool can check: a required scope from the enum, a
  description of at most 50 characters, a required body wrapped at 72 columns
  and blank lines before the body and the footers. An inline
  `breaking-change-footer` rule ties `!` to a `BREAKING CHANGE:` footer; the
  hyphenated `BREAKING-CHANGE:` is accepted too. The config imports the scope
  helper by a relative path, because commitlint loads the file through jiti,
  which does not resolve tsconfig paths.
* **Left to review.** The footer allow-list, whether a `Refs:` footer points to
  an ADR that exists, and the imperative mood cannot be checked by commitlint.
* **Renovate.** A relaxed config for Renovate pull requests turns off
  `subject-max-length`, `body-empty`, `body-max-line-length` and
  `breaking-change-footer`, because Renovate builds its titles from dependency
  names and its bodies are tables. Type, scope and `footer-leading-blank` still
  apply. Nothing uses this config yet.
* **Hooks.** `commit-msg` runs commitlint. `pre-commit` runs gitleaks, then
  lint-staged, which lints and formats the staged files only. Husky is chosen
  over Lefthook because its hooks are plain `sh` files in the repository that
  anyone can read, and they install through the `prepare` script with no extra
  binary. All text files, the hooks included, are LF through `.gitattributes`,
  so the hooks run under Git Bash on Windows.
* **gitleaks.** It is a system tool, not a pnpm dependency, so the hook checks
  that it exists and fails with an install hint that points to the README
  prerequisites. The hook uses the `git` subcommand, which older releases lack.
* **Template.** `.gitmessage` repeats the rules in the editor.
* **CI.** CI validates everything again, because `--no-verify` exists.

### Consequences

* Good, because a bad message, an unformatted file or a secret is stopped before
  it enters the history.
* Good, because a new feature becomes a valid scope with no configuration edit.
* Bad, because every contributor has to install gitleaks by hand.
* Bad, because every commit is slower, since the hooks run first.

### Confirmation

The hooks run on every commit. A bad message is rejected, and so is a valid
header without a body. An unformatted staged file is reformatted. A staged fake
secret blocks the commit. CI re-runs the same checks once the CI workflows
exist.

## Pros and Cons of the Options

### commitlint with computed scopes, Husky and gitleaks

* Good, because the rules of ADR-0002 are checked before a commit exists.
* Good, because the scope list needs no maintenance.
* Good, because the hooks are plain files that are easy to read.
* Bad, because gitleaks is installed outside the package manager.

### The same with Lefthook in place of Husky and lint-staged

* Good, because Lefthook runs hook commands in parallel from one config file.
* Bad, because it brings a second kind of configuration and a hook runner that
  is not a plain script.

### commitlint with a hand-written or free-form scope list

* Good, because there is no code to write.
* Bad, because a free-form scope allows typos, and a hand-written list goes
  stale whenever a feature is added.

### No hooks, checks in CI only

* Good, because nothing runs on a contributor's machine.
* Bad, because a problem is found only after the push, and a committed secret
  has already reached the public repository by then.

## More Information

* ADR-0002 holds the commit message rules that this tooling enforces.
* commitlint: <https://commitlint.js.org/>.
* Husky: <https://typicode.github.io/husky/>.
* lint-staged: <https://github.com/lint-staged/lint-staged>.
* gitleaks: <https://github.com/gitleaks/gitleaks>.
