# AGENTS.md

## Purpose

comicbook-vault tracks and catalogs a personal comic book collection.
It is also a place to practice spec-driven development, ADRs and TDD.

## Commands

Run everything from the repository root. Use `pnpm nx …` for project
targets and `pnpm exec <tool>` for any other binary. Never install a tool
globally.

- Targets: `pnpm nx show project <project>` lists a project's targets, such
  as `serve`, `e2e`, `db-generate` and `db-migrate`.
- Check: `pnpm nx run-many -t lint typecheck test build`,
  `pnpm nx format:check` and `pnpm exec markdownlint-cli2`. This is the green
  check before every commit. CI also runs `pnpm nx affected -t e2e` and
  `pnpm openspec validate --all --strict`.
- Mutation testing: `pnpm run mutate`.
- OpenSpec: `pnpm openspec <command>`. The skills it generates say
  `openspec …`, but that is not on the PATH. The script runs the pinned CLI
  with its telemetry off.

## Architecture in one screen

- One library per feature and side at `libs/<side>/<scope>/<feature>`, with
  `web`, `api` and `common` as sides. Its layers are the folders
  `src/<layer>/`: `domain`, `application`, `infrastructure` and
  `presentation`.
- A feature never imports another feature, only itself and the shared scopes
  `core` and `db`. A screen of several features is a page in `apps/web`.
- Lint enforces the boundaries. The rules are in ADR-0011 to ADR-0018. Read the
  ones that a change touches before planning or coding it.

## Adding a feature

1. Describe it with `/openspec-propose`. It writes the proposal, specs,
   design and tasks. Review them before anything else.
2. Create libraries and layers only with the generators, never by hand. Try
   a command with `--dry-run` first:
   ```bash
   pnpm nx g @cbv/archkit:feature --scope=<scope> --name=<name> --side=both \
     --layers=application --layers=infrastructure --layers=presentation
   pnpm nx g @cbv/archkit:layer --feature=<scope>-<name> --side=web \
     --layer=domain
   ```
3. Implement the tasks with `/openspec-apply-change`, under the TDD gate.
4. Archive the finished change with `/openspec-archive-change`.

## The TDD gate

Each behavioural change is a test task, then an implementation task
(ADR-0007).

- The agent writes the test, runs it, shows the verbatim failing output and
  stops. Code starts only after the maintainer approves. Silence is not
  approval, and no one else can approve for the maintainer.
- A test that passes at once, or fails only on a compile or import error, is
  not red yet.
- Exempt: refactors, configuration and documentation. A test that hardens
  behaviour that already exists is shown failing against a deliberate change
  to the code, and the change is then reverted.
- One commit carries the test and its code, so every commit stays green.

## Commits and pull requests

Follow `docs/adr/0002-commit-messages.md`:

- The header is `type(scope)!: description`, where `!` marks a breaking
  change and needs a `BREAKING CHANGE` footer. The scope is required. The
  description is in the imperative, lower-case and without a period.
- The body is required. It says what changed and why.
- `.gitmessage` shows the types and length limits, and commitlint enforces
  them.
- Footers are `Refs: ADR-NNNN`, which names an ADR that already exists, and
  `BREAKING CHANGE: …`. Add another only when a tool reads it.
- The scope is one of the fixed scopes in `commitlint.config.ts`, or a
  `<scope>-<feature>` for a library under `libs/`.
- Never commit with a one-line `-m`. Run
  `git config commit.template .gitmessage` once per clone.
- Branches are named `<type>/<kebab-description>`, with the type of the PR
  title, or `spike/<name>` for throwaways. Every change reaches
  `main` through a pull request. The squash commit is the PR title plus the
  PR body, so both follow the same rules. Create it with
  `gh pr create --body-file <file>`.
- Add no `Co-Authored-By` trailer and no tool attribution to commits or PRs.

## Git handover

The agent runs git itself, except `git add`, `git commit` and `git push`,
and anything that rewrites history. For those it hands the lines to the
maintainer:

- Write the message to `tmp/commit-msg.txt` and check it first with
  `pnpm exec commitlint < tmp/commit-msg.txt`.
- Hand over only these lines, in this order: one `git add <path>` per path
  (never several paths on a line, never `git add .`),
  `git commit -F tmp/commit-msg.txt`, `rm tmp/commit-msg.txt`, and the push
  lines. No `cd`: the maintainer runs them from the repository root.
- A `gh` command that changes something, such as opening or merging a PR,
  needs the maintainer's explicit go.

## Code style

- Spell names out: no single letters, no cryptic abbreviations, a catch
  binding is `error`, and functions get verbs. Wrap long lines the way
  Prettier does instead of shortening a name.
- Angular and NestJS code is object-oriented: classes, constructor
  injection and decorators. Standalone scripts in `tools/` are plain
  `.mjs` and functional: pure functions decide, one thin function does the
  I/O, and nothing is mutated in place. `tools/new-adr.mjs` is the example.
- Specs import `describe`, `it`, `expect` and `vi` from `vitest`, except the
  `tools/*.spec.mjs` files, which use `node:test`, and the end-to-end specs,
  which import `test` and `expect` from `@playwright/test`. There are no
  globals. Name a spec after what it tests, never `index.spec.ts`. Label its blocks
  `// Given`, `// When` and `// Then`. Tests of tooling that reads repository
  files run on copies of the real files.

## Scope of changes

- Do not invent layers, library kinds, tag values or commit scopes. Fit a
  need into the existing categories, or ask first, and say why it sits where
  it does.
- Add config and dependencies only together with the tool that uses them.
  Offer an extra in one line, and drop it if it is declined.
- Nothing committed may assume Windows or Linux: no `cmd /c`, no shell-only
  syntax in scripts or configs. CI runs on Linux and Windows.

## Generated files, do not edit

- `.agents/skills/` and `.claude/skills/openspec*`, written by
  `openspec init` in the `prepare` script on every install and git-ignored.
- `apps/api/migrations/**`: edit the schema, then run `db-generate`.
- `CHANGELOG.md`.

## Dependency upgrades

- The Nx group is labelled `needs-nx-migrate` and never merges itself. Follow
  ADR-0024.
- A new dependency version must satisfy the waiting time of ADR-0024.
- After a `.node-version` bump, reinstall Node with nvm, then run
  `pnpm install`.

## MCP servers

`.mcp.json` configures three servers, which Claude Code and VS Code both
read. Each runs from the pinned dev dependency with `node`, so it needs no
global install and works on every system.

- `nx-mcp`: the Nx workspace, its projects and targets.
- `angular-cli`: Angular documentation and best practices. It finds no
  projects, because Nx workspaces have no `angular.json`.
- `playwright`: browser automation for checking the running app.

## Decisions

Decisions live in `docs/adr/`, and the rules for writing them are in
`docs/adr/0001-decision-records.md`.
Accepted ADRs are never rewritten. The only edits are the status line when a
new ADR supersedes them, a link to a new ADR that changes a part of them, and
editorial edits, which the pull request names as such.
Where this file or `openspec/config.yaml` disagrees with an accepted ADR, the
ADR wins: report the difference. A new ADR updates both files in the same
change where they name or repeat its decision. Do not copy a rule from an ADR
into `openspec/config.yaml`; name the ADR.
Create every ADR with `tools/new-adr.mjs`. A proposed ADR may be edited by
hand until it is accepted.

## Never

- Commit secrets.
- Commit files under `data/`.
- Skip the hooks with `--no-verify`.
- Edit an accepted ADR beyond the status line, a link to a later ADR and
  editorial edits.
