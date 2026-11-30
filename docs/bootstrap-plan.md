# comicbook-vault — Bootstrap Plan

> Status: draft, started 2026-10-13. Last checked against upstream
> sources on 2026-11-18 and 2026-11-22: Nx 24.0.6, pnpm 10.26.0 and
> 12.22.0, Node's release schedule, Angular 22.2, NestJS 12.5 and
> nestjs-zod's peer range, Vitest 5.1, MSW 3.0, Stryker 10.1, the
> GitHub Actions majors, gitleaks 8.30 and OpenSpec 2.1.0. Any
> version-specific detail can be stale again by the time you reach
> it, so run each commit's **verify:** steps before relying on it.
>
> This file is the *how*: an ordered, numbered list of commits for
> bootstrapping the repository. Each commit is small, each leaves the
> workspace green, and each commit gives its exact files, commands,
> verification steps and commit message.
>
> Where this plan had to fill a gap or resolve a conflict on its own,
> it says so, inline at the commit where it first matters. Open
> choices are marked **⚠ Decision** (you choose before that commit).
>
> This is a plan, not a record of what already happened. Facts in it
> — tool versions, flag names, defaults — were correct when written
> but can turn out wrong once development actually starts. When that
> happens, the fix is noted **in place**, at the spot that was wrong,
> as **⚠ Corrected (YYYY-MM-DD):** followed by what was originally
> written and what it actually turned out to be. That way the
> document keeps a visible trail of what was figured out wrong and
> why, instead of silently overwriting the mistake.

---

## How to use this file

### Commit format

Each commit is labeled `C` followed by its order in the plan
(`C01`, `C02`, ...), renumbered cleanly whenever this plan itself
changes. Once real commits are pushed, inserting one between two
existing commits instead gets a letter suffix (e.g. `C07a`), so
already-pushed commit numbers never change. A commit uses these
fields, and leaves out the ones that don't apply:

- **Branch.** Not repeated per commit: `main` until phase 7, then
  the short-lived branch named at the top of each PR section.
- **Pre.** What must already be true, where that isn't obvious.
- **Do.** Steps, commands and file contents.
- **Verify.** What you run before committing. It must pass. Where a
  commit lists nothing, run `GREEN` (from phase 3 on).
- **Commit.** The exact commit message: a header, a blank line, a
  body and optional footers (see the rules below).
- **[TDD]** means the commit has behaviour. Write the test first, run
  it, check that it fails **on an assertion** (not a compile or
  import error), then implement. Test and implementation go into the
  same commit.

### The standard green check (`GREEN`)

Run this before every commit from phase 3 on. Until projects exist,
`run-many` is a no-op.

```bash
pnpm nx format:check
pnpm nx run-many -t lint typecheck test build
```

### Commit types used during bootstrap

| Type       | Used for                                                           |
| ---------- | ------------------------------------------------------------------ |
| `docs`     | ADRs, README, AGENTS.md                                            |
| `build`    | Compiler, Nx, lint and format configs; dependency additions; hooks |
| `feat`     | App and lib code, generator features                               |
| `refactor` | Restructuring code without changing behaviour (C19)                |
| `test`     | Test infrastructure (Vitest, Playwright, Stryker)                  |
| `ci`       | GitHub workflows                                                   |
| `chore`    | Everything else (repo hygiene, OpenSpec init, MCP)                 |

Every scope used below is one the commitlint `scope-enum` will accept
once it exists (phase 6). That keeps history valid in hindsight.

| Scope              | Covers                                     |
| ------------------ | ------------------------------------------ |
| `repo`             | Repo-wide changes, not tied to one project |
| `adr`              | Architecture decision records              |
| `web`              | `apps/web`                                 |
| `api`              | `apps/api`                                 |
| `web-e2e`          | `apps/web-e2e`                             |
| `core-ui`          | `libs/web/core/ui`                         |
| `db-schema`        | `libs/api/db/schema`                       |
| `archkit`          | `tools/archkit`                            |
| `ci`               | GitHub workflows                           |
| `release`          | Release tooling                            |
| `deps`             | Dependency bumps                           |
| `openspec`         | OpenSpec setup                             |

### Commit message rules (ADR-0002, from the very first commit)

Each commit's **Commit** block is the full message. Copy it as is.

**Example:**

```text
type(scope)!: description          <- header; description max 50 chars

Body: what changed and why, not     <- required; blank line before it;
how. Wrapped at 72 columns.            lines max 72 chars

Refs: ADR-NNNN                      <- optional footers, git trailer format;
BREAKING CHANGE: what breaks           blank line before them
```

**Header:** `type(scope): description`.

- The scope is required.
- The description has at most 50 characters. Use the imperative mood
  ("add", not "added"), start lower-case and don't end with a period.
- `!` before the colon marks a breaking change.

**Body:** always present. Say *what* changed and *why*. The diff
already shows *how*.

- Wrap at 72 columns.
- Separate paragraphs with a blank line.

**Footers:** in git trailer format (`Token: value`). Only these are
used:

- `Refs: ADR-NNNN`, pointing to an ADR that already exists.
- `BREAKING CHANGE: …`, which is required whenever `!` is used.

### Writing and enforcing commit messages

- **Writing the message:** don't use `git commit -m`.
  - Until C05, write the message to a file outside the repo and run
    `git commit -F <file>`.
  - From C05 on, `git commit` opens your editor with the
    `.gitmessage` template.
- **Enforcement:** commitlint enforces these rules in the
  `commit-msg` hook from phase 6 (C51/C52), and in CI from phase 7
  (C56).

### Repo hygiene grows with the tools

An ignore or attribute rule is added **in the same commit as the
tool that first produces the files**, never ahead of time. Every
such commit has an extra verify step:

- run the tool (build, test, serve or mutate, whatever creates the
  output);
- `git status` must show **no** generated files;
- `git check-ignore -v <path>` shows which rule matched.

Some Nx generators append to `.gitignore` themselves. If one already
did, keep its entry and don't add a duplicate. Either way the
`git status` check decides.

| Pattern               | File             | Added in                       |
| --------------------- | ---------------- | ------------------------------ |
| `* text=auto eol=lf`  | `.gitattributes` | C02                            |
| `node_modules/`       | `.gitignore`     | C07                            |
| `dist/`               | `.gitignore`     | C07                            |
| `tmp/`                | `.gitignore`     | C07                            |
| `.nx/cache/`          | `.gitignore`     | C07                            |
| `.nx/workspace-data/` | `.gitignore`     | C07                            |
| `.angular/`           | `.gitignore`     | C16                            |
| `coverage/`           | `.gitignore`     | C16                            |
| `test-results/`       | `.gitignore`     | C16                            |
| `playwright-report/`  | `.gitignore`     | C16                            |
| `*.ico binary`        | `.gitattributes` | C16                            |
| `*.png binary`        | `.gitattributes` | C16                            |
| `data/`               | `.gitignore`     | C25                            |
| `*.db`                | `.gitignore`     | C25                            |
| `*.db-shm`            | `.gitignore`     | C25                            |
| `*.db-wal`            | `.gitignore`     | C25                            |
| `*.db binary`         | `.gitattributes` | C25                            |
| `reports/`            | `.gitignore`     | C48                            |
| `.stryker-tmp/`       | `.gitignore`     | C48                            |
| `*.jpg binary`        | `.gitattributes` | covers feature (phase 10+)     |
| `*.jpeg binary`       | `.gitattributes` | covers feature (phase 10+)     |
| `*.webp binary`       | `.gitattributes` | covers feature (phase 10+)     |
| `.env`                | `.gitignore`     | first env-needing tool/feature |
| `.env.local`          | `.gitignore`     | first env-needing tool/feature |

C07 is the commit that creates `.gitignore` itself, taking these
lines from the scaffold's own file.

### "Verify the flag" notes

Nx, Angular, Nest, OpenSpec and drizzle-kit change their CLIs often.
When a commit says **verify:**, run `--help` first and adapt the
flags, keeping the intent. If something meaningful changes (for
example, a builder name), record it in the phase's ADR.

### From phase 7 on

`main` is protected and merges are **squash only**. The granular
commits below then live on the PR branch, and `main` gets **one
commit per PR**. Its header is the PR title and its body is the PR
description, so both follow the commit message rules. CI lints them
together (C56). Each PR's title and body are given here.

---

## Phase 0 — Machine prerequisites (no commits)

Run each step and tick it off.

### 1. Node 24 LTS via nvm-windows

Already installed; fnm was considered and not needed for a
single-version machine.

As of 2026-11-22, Node 24 is in maintenance (since 2026-10-20,
supported until 2028-04-30), and Node 26 has been the active LTS
since 2026-10-28. Node 25 and later no longer ship corepack, which
step 2 relies on, so the bootstrap stays on Node 24. Moving to 26
would mean installing pnpm another way, which ADR-0003 (corepack
pinning) would have to record.

```bash
nvm version    # check nvm-windows is current; upgrade it if it's very old
nvm install 24 # installs the latest 24.x
nvm use 24.x.y # the exact version just installed (may need an elevated prompt)
node -v        # v24.x.y — note the exact version; it goes into .node-version
```

`nvm use` switches a global symlink, which is why it may need an
elevated prompt.

nvm-windows does **not** read `.node-version`. Whenever
`.node-version` changes (e.g. a Renovate Node bump), run this in
Git Bash:

```bash
nvm install "$(cat .node-version)" && nvm use "$(cat .node-version)" \
  && corepack enable
```

**⚠ Corrected (2026-11-22):** this ended at `nvm use`. Corepack writes
its shims (`pnpm`, `pnpx`, ...) into the folder of the Node version
that is active when `corepack enable` runs. After step 2 they were in
24.22.3's folder and absent from 26.12.1's, so a newly installed
version has no `pnpm` until `corepack enable` runs for it. The pnpm
version itself sits in Corepack's own cache, which every Node version
shares, so the shims are all that is missing.

`engines` in `package.json` (C07) makes pnpm warn about a wrong
major. Add `engineStrict: true` to `pnpm-workspace.yaml` (also C07)
if you want it to fail instead.

### 2. pnpm through corepack

Node 24 still ships corepack.

pnpm must be **10.26.0 or newer** (the `allowBuilds` setting used in
C07 needs it).

```bash
corepack enable
corepack install -g pnpm@11.28.11 # not latest: see the note below
pnpm -v # confirm it's >=10.26.0
```

**⚠ Corrected (2026-11-22):** the second command was `corepack use
pnpm@latest`, and the comment on `pnpm -v` said "first run downloads
pnpm". `corepack use` is the project-level command. Corepack's source
(0.35.0 and 0.36.0, bundled with Node 24.16.0 and 24.22.3) shows that
it writes `packageManager` into `<cwd>/package.json`, creating the file
when none exists up the tree, and then runs `pnpm install`. Run in this
folder, which has no `package.json` yet, it would have left a stray one
behind and broken C01's check that `git status` lists only `docs/`.
`corepack install -g` sets the default used outside projects and
downloads pnpm itself, so `pnpm -v` only has to confirm the version.
(C07 step 3 also uses `corepack use`; a `package.json` exists there.)

**⚠ Corrected (2026-11-22):** the command installed `pnpm@latest`. On
the company registry that is pnpm 12.18.0. It installs, but `pnpm -v`
then fails: "Downloading the pnpm 12.18.0
binary for win32-x64..." and a 406 error. pnpm 12 downloads its
program, the package `@pnpm/exe.<platform>-<arch>`, on first run and
asks for it in npm's abbreviated metadata format only (pnpm's own
`get-pnpm/lib/registry.js`). The registry answers 406 to that, and
200 once plain JSON is allowed as a fallback, which is what
Corepack's own requests do. pnpm 11 and 10 are plain JavaScript and
need no download: 11.28.11 and 10.34.9 both installed here and
printed their version. 11 is the newest line that works, so pin the
highest 11.x the registry lists (`npm view pnpm@11 version`, which is
unsorted). **verify:** `pnpm -v` prints that version, with no
"Downloading" line. Go back to `latest` only once the registry stops
answering 406 to the abbreviated format.

You'll write `packageManager` in phase 2, once a `package.json`
exists.

**Local registry (required).** Locally, install only from your
company registry, configured **only** in your user `.npmrc`
(`%USERPROFILE%\.npmrc`), never in the repo:

```ini
registry=https://your-registry.example/api/npm/npm/
//your-registry.example/api/npm/npm/:_authToken=${LOCAL_NPM_TOKEN}
```

Corepack ignores `.npmrc`, so it has its own settings. They only
affect the pnpm download, not package installs. Set them before the
commands above, because the install itself downloads pnpm.

- `COREPACK_NPM_REGISTRY` (always): your registry's URL, without a
  trailing slash, as a user environment variable. Without it Corepack
  downloads pnpm from npmjs.org, and so does a bare `pnpm` that has
  no default yet. In Git Bash:
  ```bash
  setx COREPACK_NPM_REGISTRY "https://your-registry.example/api/npm/npm"
  ```
  `setx` takes the name and the value as two arguments (`NAME=value`
  is a syntax error) and only reaches programs started afterwards.
  Open a new terminal, or `export` the variable in the current one.
- `COREPACK_NPM_TOKEN` (only if your registry needs a login even to
  read): the token from your `.npmrc`, which Corepack doesn't read.
  Export it for the one command that needs it, so it isn't stored
  anywhere else.
- `COREPACK_INTEGRITY_KEYS=0` (only if your registry strips npm's
  signatures): without it the install stops with "No compatible
  signature found in package metadata". This switches the signature
  check off, and in Corepack 0.36.0 the download is then not compared
  with the registry's hash either, so Corepack takes whatever the
  registry serves. Accept that only for a registry you already trust
  for every package, and set it for the one command:
  ```bash
  COREPACK_INTEGRITY_KEYS=0 corepack install -g pnpm@11.28.11
  ```

**⚠ Corrected (2026-11-22):** this paragraph only asked for
`COREPACK_NPM_REGISTRY`, "if it can't reach npmjs.org", and "before the
`pnpm -v` above". The install before that already downloads pnpm, and a
bare `pnpm` with no default reaches npmjs.org too, so the variable is
required and comes first. It gave no `setx` command (`setx NAME=value`
is rejected) and missed the other two settings: a registry that needs a
login answers 401 to anonymous requests, and one that strips npm's
signatures stops the install (Corepack 0.36.0's source).

CI is different: it installs packages straight from **npmjs.org**
(see C07 and C55). The lockfile stores no registry URL (C07 step 6),
so the same `pnpm-lock.yaml` and `allowBuilds` policy work against
both your company registry locally and npmjs.org in CI, as long as
the two serve byte-identical tarballs for every package this repo
uses.

### 3. Git for Windows

Check with:

```bash
git --version
```

### 4. Long paths

```bash
git config --global core.longpaths true
```

In an **admin** PowerShell (a registry edit, so PowerShell rather
than Git Bash):

```powershell
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" `
  -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force
```

Sign out and back in.

### 5. Line endings

```bash
git config --global core.autocrlf false
```

### 6. VS Code extensions

Angular Language Service, ESLint, Prettier, Vitest, Playwright Test,
Nx Console.

### 7. gh CLI

```bash
winget install GitHub.cli
gh auth login # scopes: repo, workflow
```

**⚠ Corrected (2026-11-22):** the scopes also listed `admin:repo_hook`,
which lets the token manage a repository's webhooks. Nothing in this
plan creates or edits a webhook: its `gh api` calls change repository
settings, alerts and rulesets. The scope is dropped; `repo` and
`workflow` stay.

### 8. gitleaks

Needed from phase 6 but installed now:

```bash
winget install Gitleaks.Gitleaks
gitleaks version
```

### Exit check

```bash
node -v
pnpm -v
git config --global core.longpaths
git config --global core.autocrlf
gh auth status
gitleaks version
```

---

## Phase 1 — Repository seed (commits straight to `main`)

### C01 — Commit the bootstrap plan

- **Do:**
  ```bash
  cd /c/private/dev/comicbook-vault
  git init -b main
  ```
  Read `docs/` once more for anything private. The repo will be
  **public**.
- **Verify:**
  ```bash
  git status
  ```
  Lists only `docs/`.
- **Commit:**

  ```text
  docs(repo): add bootstrap plan

  Record the outcome of the bootstrap grilling sessions before any code
  exists: an ordered list of commits, each with its exact steps,
  verification and commit message.

  This file becomes historical once the ADRs are accepted.
  ```

### C02 — Repository hygiene files

- **Do:** create these files.
  - `.gitattributes`
    ```text
    * text=auto eol=lf
    ```
  - `.editorconfig`
    ```ini
    root = true

    [*]
    charset = utf-8
    end_of_line = lf
    indent_style = space
    indent_size = 4
    insert_final_newline = true
    trim_trailing_whitespace = true

    [*.md]
    trim_trailing_whitespace = false
    ```
  - No `.gitignore` yet. Every entry lands **with the tool that
    produces the files**, starting with C07 (see "Repo hygiene grows
    with the tools" above). There's no exception for `.env`: the
    plan creates no env file and the app has no secrets, so `.env`
    and `.env.local` are ignored only when a tool or feature first
    needs one. Until then, the gitleaks hook (C53) is the safety net
    for secrets.
  - `.node-version`: the **exact** version from phase 0 (e.g.
    `24.11.0`).
  - `README.md`: a short paragraph on what the project is, "status:
    bootstrapping, see docs/bootstrap-plan.md", and the
    prerequisites, the same as the Phase 0 steps above: Node 24 LTS
    (pinned in `.node-version`), pnpm through corepack, Git for
    Windows, long paths, `core.autocrlf false`, the VS Code
    extensions, the `gh` CLI and gitleaks.
- **Verify:**
  ```bash
  git add --renormalize .
  git status
  ```
  No file should show as changed only because of line endings.
- **Commit:**

  ```text
  chore(repo): add editor, git and node settings

  Indent with 4 spaces, force LF line endings via .gitattributes so the
  Husky hooks run under Git Bash on Windows, and pin the exact Node
  version in .node-version.

  There is no .gitignore yet. Each ignore rule arrives with the tool that
  produces those files.
  ```

### C03 — Minimal AGENTS.md and CLAUDE.md pointer

- **Do:**
  - `AGENTS.md` sections:
    1. Purpose (1–2 lines).
    2. Status: bootstrapping. Follow `docs/bootstrap-plan.md` in order.
    3. Never commit secrets or files under `data/`.
  - `CLAUDE.md`, exactly one line: `@AGENTS.md`
- **Commit:**

  ```text
  docs(repo): add agents.md and claude.md pointer

  AGENTS.md is the tool-neutral guide for AI agents. CLAUDE.md only
  imports it, so Claude Code reads the same rules as every other tool.

  It only covers what's true already. The ADR and commit-message
  sections arrive in C06, once ADR-0001 and ADR-0002 exist; the full
  guide follows in phase 9.
  ```

### C04 — ADR-0001, the ADR scaffolding and a skill to write ADRs

- **Do:**
  - `docs/adr/template.md`: the MADR 4 template (front matter
    `status`, `date`, `decision-makers`; then sections *Context and
    Problem Statement*, *Decision Drivers*, *Considered Options*,
    *Decision Outcome* → *Consequences*, *Confirmation*, *Pros and
    Cons of the Options*, *More Information*).
  - `docs/adr/README.md`: an index table `| # | Title | Status | Date |`,
    empty for now.
  - `.claude/skills/write-adr/SKILL.md`, with frontmatter
    `name: write-adr` and a `description` naming what it does. Body:
    given a short title, scan `docs/adr/` for the highest existing
    `NNNN`, copy `template.md` to
    `docs/adr/<NNNN+1>-<kebab-title>.md` with `status: proposed`,
    and append its row to `docs/adr/README.md`. It only scaffolds
    the file; the ADR's actual content is still written by hand in
    the conversation. **verify:** the current Claude Code skill
    file convention (frontmatter fields, invocation syntax) at the
    installed version — this surface changes. This is the first
    file under `.claude/`, seven phases before the rest of the
    Claude Code tooling (phase 9). It carries no decision-making
    content of its own, so it anticipates ADR-0022's "nothing
    normative in `.claude/`" rule (written in C70) from the first
    `.claude/` file, not just from phase 9 onward.
  - Use the skill to scaffold
    `docs/adr/0001-record-architecture-decisions.md` (this doubles as
    its own first real use) and the matching README row, then fill in
    the content and set `status: accepted`:
    - MADR 4 is the format.
    - Files are named `NNNN-kebab-title.md`.
    - Accepted ADRs are **immutable**. A change means a new ADR with
      `status: accepted`, and the old one gets
      `status: superseded by ADR-NNNN`. Only the status line of the
      old ADR may be edited.
    - The **escalation rule**: a `design.md` decision that is
      cross-cutting, hard to reverse, or adds or removes a
      dependency must become an ADR.
    - *Considered Options*: MADR 4 vs Nygard vs Y-statements.
    - Note that the bootstrap plan is historical once ADRs exist.
- **Verify:**
  - Read ADR-0001 once as a stranger would.
  - The skill run left `docs/adr/README.md` with ADR-0001's row
    already correct, so there's nothing left to reconcile by hand.
- **Commit:**

  ```text
  docs(adr): add ADR-0001 and a skill to scaffold ADRs

  Adopt MADR 4 for architecture decision records. Accepted ADRs are
  immutable and change only by being superseded. Adds the template and
  the index.

  A Claude Code skill scaffolds a numbered ADR file from the template
  and its README row; this commit's own ADR-0001 file was created with
  it. The skill only scaffolds — content is still written by hand — and
  carries no project decisions of its own, so it stays non-normative
  from this, the first .claude/ file, as ADR-0022 will later require of
  every .claude/ file.
  ```

### C05 — ADR-0002 commit message convention and `.gitmessage`

- **Pre:** C04 is committed (the ADR template and index exist).
- **Do:**
  - `docs/adr/0002-commit-message-convention.md`, with
    `status: accepted`. Content:
    - **Context:** history is the project's learning log. Squash
      commits on `main` must explain themselves, and `nx release`
      derives versions and the changelog from commit types.
    - **Decision:** Conventional Commits 1.0.0, tightened:
      - header `type(scope)!: description`; the scope is required
        and comes from the computed enum (ADR-0016);
      - the description has at most 50 characters, uses the
        imperative mood, starts lower-case and has no trailing
        period;
      - a **required** body after one blank line, explaining what
        and why, wrapped at 72 columns;
      - footers in git trailer format after one blank line:
        `Refs: ADR-NNNN` and `BREAKING CHANGE: …`. `!` requires
        `BREAKING CHANGE`;
      - squash merges: the PR title is the header and the PR
        description is the body, so both obey the same rules;
      - the convention applies from the first commit. Tooling
        enforces it from phase 6, but all earlier commits already
        comply.
    - **Considered options:**
      - plain Conventional Commits, with the body optional and
        header length 100 (the commitlint default);
      - this tightened variant (chosen);
      - free-form messages.
    - **Confirmation:** the commitlint rules in C51 and the CI job
      in C56.
  - `.gitmessage`, the template git opens in the editor (lines
    starting with `#` are stripped by git):
    ```text

    # type(scope): description         <- max 50 chars after "type(scope): "
    #                                     imperative, lower-case, no period
    # <blank line>
    # Body: what and why, wrapped at 72 columns. Required.
    # ---------------------------------------------------------------- 72 |
    # <blank line>
    # Refs: ADR-NNNN
    # BREAKING CHANGE: what breaks and how to migrate
    #
    # types: feat fix docs style refactor perf test build ci chore revert
    ```
  - Run:
    ```bash
    git config commit.template .gitmessage
    ```
    This is local config, so repeat it after every fresh clone; C68
    puts it in AGENTS.md.
  - Add the ADR-0002 row to `docs/adr/README.md`.
- **Verify:**
  - Run (no `-m`):
    ```bash
    git commit
    ```
    Your editor should open with the template.
  - Write this commit's message in it.
- **Commit:**

  ```text
  docs(adr): add ADR-0002 on commit message format

  Every commit has a header whose description has at most 50 characters
  and a body that explains what changed and why, wrapped at 72 columns.

  The convention applies from the first commit. commitlint enforces it
  from phase 6. Adds a .gitmessage template that reminds the author of the
  rules.
  ```

### C06 — Grow AGENTS.md with the ADR and commit sections

- **Pre:** C04 and C05 are committed (ADR-0001 and ADR-0002 exist).
- **Do:** add two sections to `AGENTS.md`, after the three from C03:
  4. Decisions live in `docs/adr/`. Accepted ADRs are never
     edited.
  5. Commits: follow ADR-0002 (header description max 50 chars,
     required body wrapped at 72, scope required). Include the
     list of allowed scopes.
- **Commit:**

  ```text
  docs(repo): grow agents.md with adr and commit sections

  C03's AGENTS.md only covered what existed then. Now that ADR-0001
  and ADR-0002 exist, point at them: where decisions live and how
  commits are written.
  ```

### P1 — Publish (no commit)

```bash
gh repo create comicbook-vault --public --source . --push \
  --description "Track and catalog a personal comic book collection"
```

**Exit check:** the repo is visible on GitHub with 6 commits, and
ADR-0001 is accepted.

---

## Phase 2 — Nx workspace

### C07 — Scaffold the Nx workspace

- **Do:**
  1. Generate in a sibling folder. `create-nx-workspace` refuses
     non-empty folders.
     ```bash
     cd /c/private/dev
     pnpm dlx create-nx-workspace@latest cbv-scaffold --preset=apps \
       --pm=pnpm --nxCloud=skip --workspaces=false --interactive=false
     ```
     **verify:**
     ```bash
     pnpm dlx create-nx-workspace@latest --help
     ```
     The goal is an **empty, integrated, path-alias** workspace:
     `tsconfig.base.json` with `paths`, and **no** `references` or
     `workspaces`.

     **⚠ Corrected (2026-11-22):** this note said: "As of Nx 23, no
     flag combination produces this directly — the generator always
     writes the TS project-references style (`composite: true`, no
     `paths`, `tsconfig.json` with `references: []`). Fix it by hand
     in step 4 below." Nx's source at 24.0.6 writes no tsconfig file
     at all: the `apps` preset only adds `@nx/js` and `typescript` to
     `package.json`, and `nx add @nx/js` (C08) writes no tsconfig
     either. So C11 creates `tsconfig.base.json`, and step 4 applies
     only if your scaffold has a tsconfig file anyway. **verify:**
     ```bash
     ls cbv-scaffold | grep tsconfig # expect no output
     ```
  2. Copy everything **except** `.git/`, `node_modules/`,
     `README.md`, `.gitignore` and `.editorconfig` into
     `comicbook-vault/`. Create the repo's first `.gitignore` with
     only the lines from the scaffold's one for files that exist
     after this commit: `node_modules/`, `dist/`, `tmp/`,
     `.nx/cache/`, `.nx/workspace-data/`. Drop the editor and OS
     lines, plus anything for tools you don't have yet. Delete
     `cbv-scaffold`.

     **⚠ Corrected (2026-11-22):** `.editorconfig` wasn't on this
     list, so the scaffold's copy (`indent_size = 2` in Nx 24.0.6)
     would have replaced the 4-space one from C02.
  3. In `package.json`:
     - `"name": "@cbv/source"`, `"private": true` and
       `"version": "0.0.0"`
     - `"packageManager"` written by `corepack use pnpm@11.28.11` (the
       version pinned in phase 0)
     - `"engines": { "node": ">=24 <25" }`

     **⚠ Corrected (2026-11-22):** the command was
     `corepack use pnpm@latest`. On your registry that is pnpm 12.18.0,
     which can't start (see the second correction in phase 0 step 2).
     `corepack use` would have written it into `packageManager`, and
     the install it runs next would have failed.

     **⚠ Corrected (2026-11-22):** this step didn't mention that
     `corepack use` ends by running `pnpm install` (its help says so,
     and Corepack 0.36.0 configures that for every pnpm version range).
     The first install here therefore runs before step 5 allows any
     install script and before step 7, and what it does can only be
     seen by running it. **verify:** how it ends. Warnings about
     ignored build scripts are expected, an error is not, and
     `pnpm approve-builds` (step 5) should still have ignored
     packages to list. If the install fails, write the field by hand
     and let step 7 run the first install. `corepack use` only
     writes `pnpm@<exact version>`, so this line does the same job:
     `"packageManager": "pnpm@<the version pnpm -v prints>"`
  4. **Only if the scaffold has a tsconfig file** (see the note in
     step 1; with Nx 24.0.6 it has none, so skip to step 5). Open
     `tsconfig.base.json`:
     - **Switch off the TS project-references style.** Remove
       `composite`, `declarationMap` and `emitDeclarationOnly`.
       Add an empty `"paths": {}` (filled in as libraries are
       created). In the root `tsconfig.json`, remove the
       `references` array and the `files` array it pairs with.
     - **Remove** `experimentalDecorators` and
       `emitDecoratorMetadata` if Nx put them there.
       `emitDecoratorMetadata` belongs only on the api side;
       `experimentalDecorators` belongs on the api and web sides
       (C11), because Angular's decorators need it.
     - If the TypeScript version is ≥ 6, remove `baseUrl`
       (deprecated) and make each `paths` entry start with `./`.
  5. pnpm ≥ 10 blocks dependency install scripts by default. Allow
     the ones you need with `allowBuilds` in `pnpm-workspace.yaml`
     (requires pnpm ≥ 10.26.0, pinned in phase 0; it supersedes the
     older `onlyBuiltDependencies`/`ignoredBuiltDependencies`
     settings):
     ```yaml
     allowBuilds:
       nx: true
       esbuild: true
     ```
     Start with `nx` and `esbuild`, then add the rest as they
     appear: `@swc/core`, `better-sqlite3`, `@parcel/watcher`,
     `unrs-resolver`, `lmdb`, `msgpackr-extract`.

     As of Nx 24.0.6 (checked 2026-11-22), Nx's Angular generators
     (C16) write `esbuild`, `lmdb`, `msgpackr-extract` and
     `@parcel/watcher` as `false` when pnpm is 11 or newer: they
     ship prebuilt binaries, so their install scripts have nothing
     to do. An entry you've already set is kept. Decide the final
     list, including whether those four need `true` at all, in
     ADR-0003 (C10).
     `pnpm approve-builds` is the interactive helper; run it
     yourself:
     ```bash
     ! pnpm approve-builds
     ```
  6. **Keep the registry out of the repo.** Don't add a project
     `.npmrc`: pnpm 11 and later read only registry, certificate,
     auth and proxy settings from it, and all of those belong to one
     machine. Don't set `lockfileIncludeTarballUrl` in
     `pnpm-workspace.yaml` either. That way `pnpm-lock.yaml` stores
     only names, versions and integrity hashes, so the same lockfile
     installs locally from your company registry (phase 0) and from
     npmjs.org in CI (C55) without either registry's URL baked in.
     Your company registry must serve byte-identical tarballs to
     npmjs.org for the packages this repo uses; otherwise the
     integrity check fails in one environment or the other.
  7. Run:
     ```bash
     pnpm install
     ```
- **Verify:**
  ```bash
  grep -n 'tarball:' pnpm-lock.yaml # no output: no registry URLs
  pnpm nx report
  git status # inspect every new file; nothing from cbv-scaffold/.git
  ```
  **⚠ Corrected (2026-11-22):** the first line was
  `grep -n 'resolution: {tarball' pnpm-lock.yaml`, which never
  matches a registry URL: pnpm writes a resolution as
  `{integrity: …, tarball: …}`, with `integrity` first (checked
  against pnpm 10.26.0 and 12.22.0). pnpm stores a `tarball` only
  when your registry's download path isn't the standard one, and
  that URL would then break the install in the other environment
  (CI or your machine). If this `grep` prints anything, stop and
  find out why before you commit.
- **Commit:**

  ```text
  build(repo): scaffold nx workspace with pnpm

  Create an empty integrated Nx workspace. It will use tsconfig path
  aliases instead of the TS solution setup, which Angular does not
  support yet. pnpm is pinned via packageManager and corepack.

  Nx Cloud is not connected, so the cache stays on this machine. Only
  allow-listed dependencies may run install scripts. The lockfile holds no
  registry URLs, so local and CI installs can use different registries.
  ```

### C08 — Add the Nx plugins

- **Do:**
  ```bash
  pnpm nx add @nx/js
  pnpm nx add @nx/eslint
  pnpm nx add @nx/vite
  pnpm nx add @nx/vitest
  pnpm nx add @nx/angular
  pnpm nx add @nx/nest
  pnpm nx add @nx/playwright
  ```
  Check that every `@nx/*` version equals the `nx` version. Note the
  Angular and TypeScript versions Nx installed. TypeScript is pinned
  to what Angular supports.

  As of Nx 24.0.6 (checked 2026-11-22), `@nx/vitest` infers the
  Vitest `test` targets and `@nx/vite` covers Vite itself. The
  `nxViteTsPaths` helper that C20 imports still comes from
  `@nx/vite`.
- **Verify:**
  ```bash
  pnpm nx report
  ```
  Lists all seven plugins at the same version.
- **Commit:**

  ```text
  build(repo): add nx plugins for the chosen stack

  Add @nx/js, @nx/eslint, @nx/vite, @nx/vitest, @nx/angular, @nx/nest
  and @nx/playwright, all at the same version as nx.
  ```

### C09 — Caching and named inputs

- **Do:** in `nx.json`:
  ```jsonc
  {
    "namedInputs": {
      "default": ["{projectRoot}/**/*", "sharedGlobals"],
      "sharedGlobals": [
        "{workspaceRoot}/tsconfig.base.json",
        "{workspaceRoot}/tsconfig.*.json",
        "{workspaceRoot}/.node-version"
      ],
      "production": [
        "default",
        "!{projectRoot}/**/*.spec.ts",
        "!{projectRoot}/src/testing/**",
        "!{projectRoot}/tsconfig.spec.json",
        "!{projectRoot}/vitest.config.*",
        "!{projectRoot}/vite.config.*",
        "!{projectRoot}/src/test-setup.ts",
        "!{projectRoot}/eslint.config.mjs"
      ]
    },
    "targetDefaults": {
      "build": {
        "cache": true,
        "dependsOn": ["^build"],
        "inputs": ["production", "^production"]
      },
      "test": { "cache": true, "inputs": ["default", "^production"] },
      "lint": {
        "cache": true,
        "inputs": ["default", "{workspaceRoot}/eslint.config.mjs"]
      },
      "typecheck": { "cache": true, "inputs": ["default", "^production"] },
      "e2e": { "cache": true, "inputs": ["default", "^production"] }
    }
  }
  ```
  Keep whatever `plugins` entries `nx add` wrote. Make sure
  `nxCloudId` is absent (and any other `nxCloud*` field your
  installed Nx version uses; **verify** the current field names in
  the Nx docs, since this one has changed before).
- **Verify:**
  ```bash
  pnpm nx graph
  ```
  Opens.
- **Commit:**

  ```text
  build(repo): configure nx caching and named inputs

  Cache build, test, lint, typecheck and e2e locally. The production input
  excludes specs, test helpers and test configs, so editing a test does
  not invalidate dependent builds.
  ```

### C10 — ADR-0003

- **Do:** write `docs/adr/0003-nx-monorepo-with-pnpm.md`. Cover:
  - Nx with pnpm, local cache only, and the path-alias setup (state
    which Nx version and that the TS-solution setup was **not**
    used, and why)
  - corepack pinning
  - the `allowBuilds` allow-list policy, and the npmjs.org-in-CI /
    company-registry-locally split (phase 0, C07)
  - *Considered options*: npm, Bun and Nx Cloud (all rejected)

  Add a row to the index.
- **Commit:**

  ```text
  docs(adr): add ADR-0003 on the nx monorepo

  Record Nx with pnpm, the local-only cache, the path-alias setup and the
  install-script allow-list, with npm, Bun and Nx Cloud as the rejected
  options.
  ```

**Exit check:**

```bash
pnpm nx report
pnpm nx graph
```

Both succeed; `nx graph` opens.

---

## Phase 3 — Strictness, lint and format

### C11 — Maximal TypeScript strictness and side overlays

- **Do:**
  1. `tsconfig.base.json`: create it if it doesn't exist yet (see
     C07 step 4), then set these compiler options.
     ```jsonc
     {
       "compilerOptions": {
         "target": "ES2024",
         "module": "preserve",
         "moduleResolution": "bundler",
         "lib": ["ES2024"],
         "strict": true,
         "noUncheckedIndexedAccess": true,
         "exactOptionalPropertyTypes": true,
         "noImplicitOverride": true,
         "noImplicitReturns": true,
         "noFallthroughCasesInSwitch": true,
         "noPropertyAccessFromIndexSignature": true,
         "noUnusedLocals": true,
         "noUnusedParameters": true,
         "allowUnreachableCode": false,
         "allowUnusedLabels": false,
         "verbatimModuleSyntax": true,
         "isolatedModules": true,
         "forceConsistentCasingInFileNames": true,
         "skipLibCheck": false,
         "useDefineForClassFields": true
       }
     }
     ```
     Keep `paths`, or add an empty `"paths": {}` if you created the
     file; it stays empty for now. Don't set `baseUrl` (deprecated
     since TypeScript 6), and start every `paths` entry with `./`.
     Use the `target` and `module` values that Angular's builder
     accepts at the installed version.
     `skipLibCheck` is relaxed only through an ADR, when a
     dependency's `.d.ts` breaks.
  2. Three overlay configs. Projects extend these, never the base
     directly. There are two exceptions, because no overlay fits
     them: the plugin in `tools/archkit` (C28), which belongs to no
     side, and the Playwright project `apps/web-e2e` (C16), whose
     tests run in Node and drive a browser.
     - `tsconfig.web.json`: extends base, adds
       `"lib": ["ES2024", "DOM", "DOM.Iterable"]`,
       `"erasableSyntaxOnly": true` and
       `"experimentalDecorators": true` (Angular's decorators need
       it; the base config deliberately leaves it out).
       Angular projects add `angularCompilerOptions` in their own
       tsconfig (C16), because only Angular projects read it.
     - `tsconfig.common.json`: extends base,
       `"erasableSyntaxOnly": true`, `"types": []`. The empty `types`
       keeps `@types/node` globals out of code that must run in the
       browser too, so it's a second guard next to the `node:*` ban.
     - `tsconfig.api.json`: extends base, `"types": ["node"]`,
       `"experimentalDecorators": true`,
       `"emitDecoratorMetadata": true`.

     Every api project extends `tsconfig.api.json`, so even api
     libs without Nest classes carry the decorator flags. That keeps
     the overlays at three files; the purity bans (C31) still keep
     `@nestjs/*` out of api domain and application.
- **Verify:**
  ```bash
  pnpm exec tsc -p tsconfig.base.json --noEmit
  ```
  Should report "No inputs were found". That's expected; the point
  is that the config itself parses. Do the same for each overlay.
- **Commit:**

  ```text
  build(repo): enforce maximal typescript strictness

  Turn on every strictness flag in tsconfig.base.json and add three side
  overlays. Web and common get erasableSyntaxOnly, and common also drops
  ambient types so node globals cannot leak in. Web also gets
  experimentalDecorators, which Angular needs, and api gets both
  decorator flags that NestJS needs.

  Refs: ADR-0003
  ```

### C12 — Prettier

- **Do:**
  - Install (it's probably already present from Nx; pin it):
    ```bash
    pnpm add -D prettier
    ```
  - `.prettierrc`, stated explicitly even though Prettier would read
    the same values from `.editorconfig` (Nx generators run Prettier,
    so generated files come out with 4 spaces too):
    ```json
    {
      "singleQuote": true,
      "printWidth": 100,
      "useTabs": false,
      "tabWidth": 4
    }
    ```
    Add the `overrides` for `*.html` that Angular projects usually use
    (`"parser": "angular"`).
  - `.prettierignore`: `dist`, `coverage`, `.nx`, `node_modules`,
    `pnpm-lock.yaml`, `apps/api/migrations`, `CHANGELOG.md`,
    `reports`, `tmp`. Generated OpenSpec files get added in C65.
  - Run once:
    ```bash
    pnpm nx format:write
    ```
    This re-indents every file scaffolded so far (Nx emits 2
    spaces) to 4 spaces, so expect a large but purely mechanical
    diff.
- **Verify:**
  ```bash
  pnpm nx format:check
  ```
- **Commit:**

  ```text
  build(repo): add prettier formatting

  Prettier owns formatting, so ESLint only reports code problems.
  Migrations, the changelog and generated files are ignored.

  Reformat everything scaffolded so far from 2 to 4 spaces in this commit,
  so later diffs contain only real changes.
  ```

### C13 — ESLint flat config: the type-aware TypeScript base

- **Do:**
  - Install (`@nx/eslint-plugin` is already present):
    ```bash
    pnpm add -D eslint typescript-eslint eslint-plugin-sonarjs \
      eslint-plugin-unicorn eslint-config-prettier
    ```
  - Root `eslint.config.mjs`, composed in this order:
    1. `nx.configs['flat/base']`
    2. `nx.configs['flat/typescript']`
    3. `tseslint.configs.strictTypeChecked` and
       `stylisticTypeChecked`, with:
       ```js
       languageOptions.parserOptions: {
         projectService: {
           allowDefaultProject: ['*.mjs', '*.ts'],
         },
         tsconfigRootDir: import.meta.dirname,
       }
       ```
    4. `sonarjs.configs.recommended`
    5. `unicorn.configs.recommended`, with each disabled rule
       commented with *why*. Likely candidates:
       `unicorn/name-replacements`, and `unicorn/no-null` because
       SQL and Drizzle use `null`. Every disable goes into ADR-0005.
    6. `tseslint.configs.disableTypeChecked` for `**/*.{js,mjs,cjs}`
    7. `@nx/enforce-module-boundaries` with an empty
       `depConstraints: []`. It gets filled in C30–C32.
    8. `eslintConfigPrettier` **last**
  - Global ignores: `dist`, `coverage`, `.nx`, `tmp`,
    `apps/api/migrations`, `reports`.
  - This is the only ESLint config. Generate every project with
    `--linter=none`: `@nx/eslint/plugin` (C08) infers a `lint` target
    for each project from this root config, so a project needs no
    `eslint.config.mjs` of its own, and the generators install no
    plugins and add no blocks that this plan doesn't verify.
  - Not added here: the Angular, Nest, Vitest and Playwright
    blocks. Each is added **in the commit that creates the first
    files it lints** (C16, C18, C20 and C47), because an unverifiable
    config block is how a silently broken rule gets in.
- **Verify:**
  ```bash
  pnpm exec eslint eslint.config.mjs
  ```
  It lints itself and must be clean.
- **Commit:**

  ```text
  build(repo): add type-aware eslint flat config

  Lint all TypeScript with typescript-eslint strictTypeChecked and
  stylisticTypeChecked, sonarjs and unicorn, with eslint-config-prettier
  last.

  Framework-specific blocks are added later, together with the first files
  they lint, so every block is verified when it lands. Projects are
  generated with --linter=none and get their lint target from this file.
  ```

### C14 — The `typecheck` target convention

- **Do:** `targetDefaults.typecheck` (C09) already sets caching. Add
  the shared definition to `nx.json` `targetDefaults`:
  ```jsonc
  "typecheck": {
    "cache": true,
    "inputs": ["default", "^production"],
    "executor": "nx:run-commands",
    "options": {
      "cwd": "{projectRoot}",
      "parallel": false,
      "commands": [
        "tsc --noEmit -p tsconfig.lib.json",
        "tsc --noEmit -p tsconfig.spec.json"
      ]
    }
  }
  ```
  `targetDefaults` configure targets but **don't create them**.
  Nx's TypeScript plugin does: `nx add @nx/js` (C08) registers
  `@nx/js/typescript` in `nx.json`, and Vite's setup registers it
  again if it's missing. In this workspace it gives every project
  with a `tsconfig.json` and a `project.json` an inferred
  `typecheck` target, unless the project's build already
  typechecks. These defaults then replace that target's options,
  so it runs the commands above. Projects created by hand (C16,
  C18, C23, C24) still declare `"typecheck": {}`, and the generator
  writes it (C34), so no project depends on the plugin for it. Apps
  override `commands` with their `tsconfig.app.json`. **verify:**
  to see which definition a project ended up with, run:
  ```bash
  pnpm nx show project <name>
  ```

  **⚠ Corrected (2026-11-22):** this said that a project only has
  `typecheck` if its `project.json` declares it. That missed the
  `@nx/js/typescript` plugin from C08 (checked against Nx 24.0.6's
  source). A project without `tsconfig.lib.json` then needs its own
  `commands`; C16 checks `web-e2e`.
- **Verify:** `GREEN`, which is trivially green because there are no
  projects yet.
- **Commit:**

  ```text
  build(repo): add cacheable typecheck defaults

  Define how typecheck runs and caches in targetDefaults. Nx does not
  create targets from defaults, so each project opts in with an empty
  typecheck entry.
  ```

### C15 — ADR-0004 and ADR-0005

- **Do:**
  - `0004-maximal-typescript-strictness.md`: the flag list; the
    overlays, why there are three, and the two exceptions (C16,
    C28); `skipLibCheck: false`, the supersede-to-relax rule, and
    the `skipLibCheck: true` that Nx's Angular generators write and
    C16 removes; and a section *Known clashes* that starts empty and
    is extended only by superseding.
  - `0005-lint-and-format-toolchain.md`: every plugin, the disabled
    unicorn rules with reasons, "blocks are added with the first
    files they lint", the single root config (projects are generated
    with `--linter=none`), and Prettier vs Biome.
- **Commit:**

  ```text
  docs(adr): add ADRs on strictness and linting

  ADR-0004 records the strictness flags and the three overlays. ADR-0005
  records the lint and format toolchain, including every disabled unicorn
  rule and the reason for it.
  ```

**Exit check:** `GREEN` passes on the empty workspace.

---

## Phase 4 — Apps, technical libs, generators and boundaries

This is the largest phase. The order matters: apps, then the
technical libs, then the database, then the plugin project, then
boundaries with their canaries, then the generator features, then
the exit check, then the ADRs.

> **How `tools/archkit` is tagged.** `tools/archkit` is left
> **untagged**. It lives under `tools/`, not `libs/`, so the libs'
> `onlyDependOnLibsWithTags` constraints and the "three tags"
> consistency test, which scan `libs/` only, don't apply to it.
>
> **Where the health check lives.** `GET /api/health` is a
> composition-root technical endpoint in `apps/api` that runs
> `SELECT 1`. The web shell shows **no** health UI. The phase-4
> exit and the e2e smoke test check `/api/health` **through the web
> dev-server proxy**.
>
> Commits C27 and C47 implement this.
>
> **Where shared domain types live.** Shared domain types belong in
> `libs/common/core/types`, `src/domain/`, behind the
> `@cbv/common/core/types/domain` alias, tagged
> `side:common,scope:core,feature:core-types`. The library itself
> is not created at bootstrap: which domain types are actually
> needed, and their business rules, aren't decided yet, and belong
> to a spec, not to bootstrap. The library is created in feature 1's
> OpenSpec change, once a real feature needs it.

> **Future backend services use a gateway pattern.** `apps/api` is
> the only backend process the web frontend ever calls. A future
> service with its own responsibility (e.g. a crawler checking
> comic availability) is its own app, called by `api` over HTTP,
> and never called directly by `web`. `api` owns any WebSocket
> connection to the browser, relaying progress from a service it
> called. Such a service gets a new tag value, `side:service`,
> rather than reusing `side:api`: Nx tags enforce
> `onlyDependOnLibsWithTags`, so giving it its own side value keeps
> that constraint able to guarantee no project imports a service's
> code directly — not even `api` — which is what keeps the
> HTTP-only boundary real instead of just a convention. The side
> rule such a project would need, mirroring the existing table:
> `side:service` → `side:service`, `side:common`. No app or
> `side:service` library is created now; this only reserves the
> vocabulary and the rule for whenever such a service is actually
> proposed through OpenSpec. That proposal also needs to add the
> `side:service` depConstraint to `eslint/module-boundaries.mjs`
> (C30) and the side value to the consistency test (C36) and to
> ADR-0007, which records the side table.

### C16 — Angular app shell

- **Do:**
  **Upgrade to the newest Angular first.** `@nx/angular` pins
  `@angular/core` to whatever it shipped with (C08), which may lag
  the latest release. Compare the version against the latest on
  the registry:
  ```bash
  pnpm ls @angular/core
  ```
  If newer, run (keeps Nx and Angular in lockstep):
  ```bash
  pnpm nx migrate latest
  pnpm install
  ```
  Confirm `GREEN` before continuing. Record the version you land on
  for ADR-0009.

  Then generate the app:
  ```bash
  pnpm nx g @nx/angular:application --directory=apps/web --name=web \
    --prefix=cbv --style=scss --ssr=false --routing=true \
    --standalone=true --bundler=esbuild \
    --unitTestRunner=vitest-angular --e2eTestRunner=playwright \
    --zoneless=true --linter=none --tags=type:app
  ```
  `vitest-angular` needs the `esbuild` bundler and Angular ≥ 21,
  guaranteed by the upgrade above. `zoneless` already defaults to
  `true`; if a future Nx version drops the flag, call
  `provideZonelessChangeDetection()` and remove `zone.js` from
  polyfills by hand.

  Then install the coverage provider together with `vitest`. The
  provider has to match the `vitest` version, and the Angular
  unit-test builder refuses `--coverage` without a provider:
  ```bash
  pnpm add -D vitest @vitest/coverage-v8
  ```

  Then edit:
  1. `apps/web/tsconfig.json` extends `../../tsconfig.web.json`.
     Add `angularCompilerOptions`:
     ```jsonc
     {
       "strictTemplates": true,
       "strictInjectionParameters": true,
       "strictInputAccessModifiers": true,
       "strictStandalone": true,
       "extendedDiagnostics": { "defaultCategory": "error" }
     }
     ```
     The generator also writes its own `compilerOptions` into this
     file, keeping only the values that differ from the base config.
     Delete `skipLibCheck: true` from them, so C11's `false` applies.
     The others it writes (`experimentalDecorators`, `importHelpers`,
     `target`) can stay. If `typecheck` then fails inside a
     dependency's `.d.ts`, that's the case C11 describes: relax it
     through an ADR.

     **⚠ Corrected (2026-11-22):** this step didn't mention those
     `compilerOptions`. Nx 24.0.6's Angular app and library
     generators write `skipLibCheck: true`, which would have quietly
     relaxed C11's `false` for every web project.
  2. Delete the Nx welcome component. The root `App` component gets
     `ChangeDetectionStrategy.OnPush` and a template of just
     `<router-outlet />` inside a `<main>`.
  3. `app.config.ts`: `provideZonelessChangeDetection()` and
     `provideRouter(routes, withComponentInputBinding())`. Add
     `provideHttpClient(withFetch())` now; feature infrastructure
     will need it, and the app is the composition root.
  4. `app.routes.ts`:
     `[{ path: '', loadComponent: () => import('./pages/home.page') }]`
  5. `apps/web/src/app/pages/home.page.ts`: a standalone, OnPush,
     `export default` component with an `<h1>` heading only:
     "Welcome to comicbook-vault". The generated Playwright example
     checks the `<h1>` for "Welcome" until C47 replaces it.
  6. `project.json` gets:
     ```jsonc
     "typecheck": {
       "options": {
         "parallel": false,
         "commands": [
           "tsc --noEmit -p tsconfig.app.json",
           "tsc --noEmit -p tsconfig.spec.json"
         ]
       }
     }
     ```
  7. `apps/web-e2e/project.json` gets tags `["type:app"]`. Its
     `tsconfig.json`, written by Nx's Playwright generator, extends
     `tsconfig.base.json` directly. Leave it that way: it's C11's
     second exception to the overlay rule.
  8. ESLint:
     ```bash
     pnpm add -D angular-eslint
     ```
     Add a block for `apps/web/**` and `libs/web/**`:
     - `angular.configs.tsRecommended`
     - component and directive selector prefix `cbv`
     - `processor: angular.processInlineTemplates`
     - for `*.html`: `angular.configs.templateRecommended` and
       `templateAccessibility`
  9. Fix the generated spec so it renders `App` and checks that
     `<main>` exists.
  10. Hygiene: `.gitignore` gets `.angular/` (the Angular build
      cache), `coverage/`, `test-results/` and
      `playwright-report/`. `.gitattributes` gets `*.ico binary`
      and `*.png binary` for the favicon and assets.
- **Verify:**
  - `GREEN`
  - Run:
    ```bash
    pnpm nx show project web
    ```
    Lists a `lint` target, which Nx infers from the root config
    (C13): `apps/web` has no `eslint.config.mjs` of its own.
  - **Lint smoke:** temporarily change the `App` selector to
    `app-root`; `nx lint web` must fail on the selector prefix.
    Revert.
  - Run:
    ```bash
    pnpm nx test web --coverage
    pnpm exec playwright install chromium
    pnpm nx e2e web-e2e -- --project=chromium
    ```
    The generated Playwright config lists Firefox and WebKit too, which
    aren't installed yet. Afterwards:
    ```bash
    git status # shows no generated files
    git check-ignore -v .angular coverage # names the matching rules
    ```
  - Run:
    ```bash
    pnpm nx serve web
    ```
    Shows the heading at http://localhost:4200
  - **Strict-template smoke:** temporarily bind an unknown property
    in `home.page.ts`; `nx build web` must fail. Revert.
  - **Typecheck targets (C14):** if `GREEN` fails on
    `web-e2e:typecheck` because `tsconfig.lib.json` doesn't exist,
    the TypeScript plugin gave `web-e2e` a `typecheck` target that
    runs C14's default commands. Add this to
    `apps/web-e2e/project.json`, then run `pnpm nx typecheck web-e2e`:
    ```jsonc
    "typecheck": {
      "options": { "commands": ["tsc --noEmit -p tsconfig.json"] }
    }
    ```
- **Commit:**

  ```text
  feat(web): scaffold the angular app shell

  Create apps/web as a zoneless, standalone Angular app without SSR, with
  Vitest and its V8 coverage provider for unit tests and Playwright for
  e2e.

  Strict template checks fail the build, and every route lazy-loads a page
  from src/app/pages. Ignore the Angular cache and the coverage and
  Playwright output, which this commit is the first to produce.
  ```

### C17 — Angular Material (M3)

- **Do:**
  ```bash
  pnpm add @angular/material @angular/cdk # same major as @angular/core
  pnpm nx g @angular/material:ng-add --project=web
  ```
  Every current version of the schematic always generates an M3
  theme through the `mat.theme(...)` API; `--theme` only picks one
  of four preset starting colors (azure-blue, rose-red,
  magenta-violet, cyan-orange). For an actual custom color, generate
  a palette from a hex seed instead:
  ```bash
  pnpm nx g @angular/material:theme-color \
    --primaryColor=#<hex> --directory=apps/web/src/
  ```
  **verify:** the generator id and its prompts at your installed
  version. It takes no `--project`; `--directory` is the only way to
  place the output. It writes `_theme-colors.scss` with
  `$primary-palette` and `$tertiary-palette` map variables derived
  from `--primaryColor`. `--secondaryColor`, `--tertiaryColor`,
  `--neutralColor`, `--neutralVariantColor` and `--errorColor` are
  each optional and fall back to Material-generated tones.

  In `styles.scss`, pass the generated palettes into `mat.theme(...)`
  instead of a preset:
  ```scss
  @use './theme-colors' as theme;

  html {
    @include mat.theme((
      color: (
        primary: theme.$primary-palette,
        tertiary: theme.$tertiary-palette,
      ),
      typography: Roboto,
      density: 0,
    ));
  }
  ```
  Put a `<mat-toolbar>` with the app name in `App`, which the app
  shell may import.
- **Verify:** `GREEN`; the toolbar renders in the served app.
- **Commit:**

  ```text
  feat(web): add angular material with a custom m3 theme

  Material and CDK provide the component set. The theme uses a palette
  generated from a custom seed color, not one of the four presets. The
  app shell shows a toolbar to prove that the theme is applied.
  ```

### C18 — Nest app on Express

- **Do:**
  ```bash
  pnpm nx g @nx/nest:application --directory=apps/api --name=api \
    --frontendProject=web --unitTestRunner=none --e2eTestRunner=none \
    --strict=true --linter=none --tags=type:app
  ```
  `--frontendProject=web` writes `apps/web/proxy.conf.json`,
  proxying `/api` to `http://localhost:3000` (the default port), and
  makes `apps/web`'s `serve`/`dev` target depend on `api:serve` — so
  `nx serve web` also starts the api. `--unitTestRunner=none` is
  used because Vitest gets wired by hand in C20.

  **Pin the Nest packages to the 11.x line.** The generator
  installs whatever `@nestjs/*` major is current. `nestjs-zod`
  (C21) caps its peer range at `@nestjs/common`/`@nestjs/swagger`
  `^11`, one major behind Nest's current latest (12.x). Run:
  ```bash
  pnpm add @nestjs/common@^11 @nestjs/core@^11 \
    @nestjs/platform-express@^11
  ```
  (and `@nestjs/testing@^11` once it's installed in C20), confirm
  `GREEN`, and record the pin in ADR-0010 with the reason. Revisit
  once `nestjs-zod` supports Nest 12.

  Then:
  1. `apps/api/tsconfig.json` (and app/spec) extend
     `../../tsconfig.api.json`.
  2. **The `module` setting under `verbatimModuleSyntax`.** With
     `module: commonjs`, TypeScript's `verbatimModuleSyntax` rejects
     plain ESM `import`/`export` syntax (error TS1286, "ECMAScript
     imports and exports cannot be written in a CommonJS file under
     'verbatimModuleSyntax'"). Keep `module: preserve` (inherited)
     in `tsconfig.app.json` and let **webpack** produce the
     CommonJS bundle instead. Don't switch to esbuild, which doesn't
     emit decorator metadata.
  3. `main.ts`: `app.listen(port, '127.0.0.1')`. Binding to
     localhost only is the safe default until the local-runtime ADR
     exists (Phase 10).
  4. Add `"typecheck"` to `project.json` (`tsconfig.app.json`).
  5. ESLint block for `apps/api/**/*.ts` and `libs/api/**/*.ts`:
     ```js
     languageOptions.parserOptions: {
       emitDecoratorMetadata: true,
       experimentalDecorators: true,
     }
     rules: {
       '@typescript-eslint/consistent-type-imports': [
         'error',
         { fixStyle: 'separate-type-imports' },
       ],
     }
     ```
     NestJS's dependency injection reads constructor parameter types
     at runtime via `emitDecoratorMetadata`, so a decorated class's
     type must stay a real import, not `import type`; with both
     decorator flags set, the rule already knows this and stops
     autofixing those imports away.
- **Verify:**
  - `GREEN`
  - Run:
    ```bash
    pnpm nx build api
    node dist/apps/api/main.js
    ```
    Starts, and in another shell:
    ```bash
    curl http://127.0.0.1:3000/api
    ```
    Answers.
  - Stop the server.
- **Commit:**

  ```text
  feat(api): scaffold the nest app on express

  Create apps/api on the Express platform, bound to 127.0.0.1, with a dev
  proxy from apps/web for /api.

  The app keeps module preserve and lets webpack emit CommonJS, because
  verbatimModuleSyntax rejects ESM syntax under module commonjs.
  ```

### C19 — Shared app bootstrap function

- **Do:** create `apps/api/src/app/configure-app.ts` exporting
  `configureApp(app: INestApplication): void`. It calls
  `app.setGlobalPrefix('api')` (every route is served under `/api`)
  and `app.enableShutdownHooks()` (lets Nest run each module's
  `onApplicationShutdown`/`onModuleDestroy` hooks on `SIGTERM`, so a
  dropped DB connection gets closed cleanly instead of leaking).
  `main.ts` calls it, and so does every integration test (C20), so
  tests run the same setup as production.
- **Verify:** `GREEN`; the app still serves `/api`.
- **Commit:**

  ```text
  refactor(api): share app setup with tests

  Move the global prefix and the shutdown hooks into configureApp, so
  integration tests boot the app exactly as main.ts does.
  ```

### C20 — Vitest with unplugin-swc for the api [TDD]

- **Do:**
  - Install:
    ```bash
    pnpm add -D unplugin-swc @swc/core @nestjs/testing@^11 supertest \
      @types/supertest @vitest/eslint-plugin
    ```
    `vitest` and `@vitest/coverage-v8` came with C16. Allow
    `@swc/core` to build (see C07). `@nestjs/testing` is pinned to
    `^11` to match the rest of Nest (C18).
  - `apps/api/vitest.config.mts`:
    ```ts
    import swc from 'unplugin-swc';
    import { defineConfig } from 'vitest/config';
    import {
      nxViteTsPaths,
    } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';

    export default defineConfig({
      root: import.meta.dirname,
      plugins: [nxViteTsPaths(), swc.vite({ module: { type: 'es6' } })],
      test: {
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        globals: false,
        coverage: {
          provider: 'v8',
          reportsDirectory: '../../coverage/apps/api',
        },
      },
    });
    ```
    `swc.vite(...)` reads `apps/api/tsconfig.json`'s
    `experimentalDecorators`/`emitDecoratorMetadata` (set in C18)
    on its own, so there's nothing decorator-specific to configure
    here — this one option is only about the output module format.
    `globals: false` means specs import `describe`, `it` and
    `expect` from `vitest` explicitly, which keeps them strict.
  - `apps/api/tsconfig.spec.json` includes `src/**/*.spec.ts` and
    `vitest.config.mts`. Wire it in the two places a hand-made
    tsconfig needs:
    - add `{ "path": "./tsconfig.spec.json" }` to the `references`
      in `apps/api/tsconfig.json`. ESLint's project service looks a
      file up through that `tsconfig.json`, and Nx's Node template
      lists only `tsconfig.app.json` there;
    - add `tsc --noEmit -p tsconfig.spec.json` to the api's
      `typecheck` commands (C18), because Vitest with SWC strips
      types without checking them.

    **⚠ Corrected (2026-11-22):** this created `tsconfig.spec.json`
    without either step, so `GREEN`'s lint would probably have
    rejected the api's spec files, and nothing typechecked them.
  - Wire a `test` target. It's inferred if `@nx/vitest` is
    registered in `nx.json` `plugins` (C08); otherwise add it.
    **verify:**
    ```bash
    pnpm nx show project api
    ```
  - ESLint block for `**/*.spec.ts`:
    - `vitest.configs.recommended`
    - `vitest/no-focused-tests: error`,
      `vitest/no-disabled-tests: error`,
      `vitest/valid-expect: error` — `no-disabled-tests` is only
      `warn` in the recommended config; the other two are already
      `error` there, so this just makes the override explicit.
  - **Test first:** `apps/api/src/app/app.module.spec.ts` boots the
    **full** `AppModule` via
    `Test.createTestingModule({ imports: [AppModule] })`, calls
    `configureApp`, and runs supertest `GET /api` expecting 200 and
    the generated body. Booting the full module is what catches DI
    that breaks silently, as the DI smoke below shows. Write it, see
    red (e.g. by asserting the wrong body first), then fix.
  - Delete the generated `app.controller.spec.ts` and the Jest
    leftovers, if any.
- **Verify:**
  - Run:
    ```bash
    pnpm nx test api
    ```
    Is green.
  - **DI smoke:** temporarily change the `AppService` import in
    `app.controller.ts` to `import type`. The test must fail with a
    Nest DI error, which proves decorator metadata is emitted under
    Vitest. Revert.
  - **Spec lint and typecheck smoke:** `pnpm nx lint api` must lint
    `app.module.spec.ts` without a "was not found by the project
    service" error. Then temporarily add
    `export const broken: number = 'a';` to that spec:
    `pnpm nx typecheck api` must fail on it. Revert.
- **Commit:**

  ```text
  test(api): run api tests with vitest and swc

  esbuild does not emit decorator metadata, so Vitest compiles through
  unplugin-swc.

  The first test boots the full AppModule. It catches DI that breaks
  silently when an injected class is imported as a type.
  ```

### C21 — OpenAPI and Zod validation [TDD]

- **Do:**
  - Install:
    ```bash
    pnpm add @nestjs/swagger@^11 nestjs-zod zod
    ```
    `@nestjs/swagger` is pinned to `^11` for the same reason as
    C18: `nestjs-zod`'s peer range doesn't reach Nest 12 yet.
    **verify:** that the installed `nestjs-zod` major still
    supports the installed Zod major (v4) and the pinned Nest
    major — both are peer-dependency ranges that can shift.
  - In `configureApp`: build a `DocumentBuilder` (title
    `comicbook-vault`, version from `package.json`), then
    `SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(document))`.
  - In `AppModule`: `{ provide: APP_PIPE, useClass: ZodValidationPipe }`.
  - **Test first:** `GET /api/docs-json` returns 200 with `openapi`
    starting `3.`.
- **Verify:** `GREEN`; http://127.0.0.1:3000/api/docs renders.
- **Commit:**

  ```text
  feat(api): add openapi docs and zod validation

  Serve the OpenAPI document at /api/docs and validate every request with
  a global ZodValidationPipe from nestjs-zod.
  ```

### C22 — Typed runtime configuration [TDD]

- **Do:**
  - `apps/api/src/app/config.ts` exports
    `loadConfig(env: NodeJS.ProcessEnv)`, which returns
    `{ host, port, dbPath, coversDir }`. Defaults:
    - `host` `127.0.0.1`
    - `port` `3000`
    - `dbPath` `data/vault.db`
    - `coversDir` `data/covers`
  - Relative paths resolve against `process.cwd()`, which is the
    workspace root under `nx serve`. Parse with Zod; the app may
    import anything. Invalid input (e.g. `PORT=abc`) throws a
    readable error.
  - Provide it as a `CONFIG` token in `AppModule`. `main.ts` uses
    it for `listen`.
  - **Tests:** defaults; env overrides; relative → absolute; an
    invalid port is rejected.
  - Don't add `@nestjs/config`, which wasn't decided.
- **Verify:** `GREEN`
- **Commit:**

  ```text
  feat(api): load runtime config from env

  Read host, port, database path and covers directory from the
  environment, with local defaults under data/.

  Invalid values fail at startup with a readable error instead of failing
  later at runtime.
  ```

### C23 — `web/core/ui`

- **Do:**
  ```bash
  pnpm nx g @nx/angular:library --directory=libs/web/core/ui \
    --name=web-core-ui --importPath=@cbv/web/core/ui/presentation \
    --prefix=cbv --standalone=true --skipModule=true \
    --unitTestRunner=vitest-analog --linter=none \
    --tags=side:web,scope:core,feature:core-ui
  ```
  `vitest-analog` is used, not `vitest-angular`: the latter needs a
  buildable/publishable library, and this one is neither (no
  `--buildable`/`--publishable` flag). **verify:** this still holds
  at your installed version.
  - **Library layout** (the same for every library; ADR-0006). A
    library is one feature on one side, and its layers are folders:
    - delete the generated `src/index.ts` and `src/lib/`;
    - code goes into one folder per layer. Each layer folder's
      `index.ts` is the public API of that layer;
    - in `tsconfig.base.json`, point each layer's alias at it, e.g.:
      ```json
      "@cbv/web/core/ui/presentation": [
        "./libs/web/core/ui/src/presentation/index.ts"
      ]
      ```
  - Apply that layout with a single `src/presentation/` folder. Its
    `index.ts` contains `export {};`, and the alias
    `@cbv/web/core/ui/presentation` points at it.
  - Delete the sample component. Components arrive with the
    features that need them (a confirm dialog, a cover thumbnail
    and a page shell are the likely first ones, all of them
    feature-driven).
  - The tsconfig extends `tsconfig.web.json` with the same
    `angularCompilerOptions` as C16. Delete the `skipLibCheck: true`
    that Nx writes into its `compilerOptions`, as in C16.
  - In the Vitest config, set `passWithNoTests: true`. Add
    `"typecheck": {}`.
- **Verify:** `GREEN`
- **Commit:**

  ```text
  feat(core-ui): add empty core ui library

  Create the home for dumb, input/output-only shared components in
  src/presentation. It stays empty until a feature needs a shared
  component.
  ```

### C24 — `api/db/schema`

- **Do:**
  - Install:
    ```bash
    pnpm add drizzle-orm better-sqlite3
    pnpm add -D drizzle-kit @types/better-sqlite3
    ```
    Allow `better-sqlite3` to build, and confirm that a **prebuilt**
    binary was used: no `node-gyp` output, and no Visual Studio
    Build Tools needed. Re-check this before every Node upgrade.
  ```bash
  pnpm nx g @nx/js:library --directory=libs/api/db/schema \
    --name=api-db-schema \
    --importPath=@cbv/api/db/schema/infrastructure \
    --bundler=none --unitTestRunner=vitest --linter=none \
    --tags=side:api,scope:db,feature:db-schema
  ```
  - Apply the C23 library layout with a single
    `src/infrastructure/` folder.
  - The tsconfig extends `tsconfig.api.json`.
  - `src/infrastructure/schema.ts`: `export {};`, with the comment
    "all Drizzle tables of the single SQLite DB live here
    (ADR-0012)".
  - `src/infrastructure/database.ts`:
    - `export const DATABASE = Symbol('DATABASE');` — a plain
      symbol, so no `@nestjs` import is needed.
    - `export type Database = BetterSQLite3Database<typeof schema>;`
    - Feature repositories inject the connection through this
      token.
  - `src/infrastructure/index.ts` re-exports both, plus
    `* as schema`.
  - `passWithNoTests: true`; add `"typecheck": {}`.
- **Verify:** `GREEN`
- **Commit:**

  ```text
  feat(db-schema): add schema lib and db token

  All Drizzle tables of the single SQLite database will live in this
  library. It also exports the DATABASE injection token and the Database
  type that feature repositories depend on.
  ```

### C25 — The Drizzle connection in the app [TDD]

- **Do:**
  - `apps/api/src/app/database.providers.ts`: a provider for
    `DATABASE` that:
    - takes `CONFIG` as input
    - `mkdirSync(dirname(dbPath), { recursive: true })`
    - `new Database(dbPath)`
    - `sqlite.pragma('foreign_keys = ON')`
    - `sqlite.pragma('journal_mode = WAL')`
    - returns `drizzle(sqlite, { schema })`
  - Close the connection in `onApplicationShutdown`, e.g. from a
    small `DatabaseLifecycle` provider.
  - **Test first (integration):** boot `AppModule` with `DB_PATH`
    set to a temp file (`mkdtempSync`). Assert that
    `PRAGMA foreign_keys` returns `1` and `PRAGMA journal_mode`
    returns `wal`. Clean up the temp dir in `afterEach`. `:memory:`
    can't run WAL, which is why the test uses a temp file.
  - Hygiene: `.gitignore` gets `data/`, `*.db`, `*.db-shm` and
    `*.db-wal` (WAL creates the side files). `.gitattributes` gets
    `*.db binary`. This is the first commit that writes the real
    collection to disk, and nothing under `data/` may ever be
    committed.
- **Verify:**
  - `GREEN`.
  - Run:
    ```bash
    pnpm nx serve api
    ```
    Creates `data/vault.db` (and `-wal`/`-shm` while running).
  - ```bash
    git status # shows none of them
    git check-ignore -v data/vault.db # names the rule
    ```
- **Commit:**

  ```text
  feat(api): open sqlite with foreign keys and wal

  Provide the Drizzle connection from the app. SQLite leaves foreign keys
  off by default, so every connection enables them, together with WAL
  journaling.

  The connection is closed on application shutdown. Ignore data/ and all
  database files, because the collection must never reach the repository.
  ```

### C26 — drizzle-kit config, migration targets and the initial migration

- **Do:**
  - `apps/api/drizzle.config.ts`:
    ```ts
    import { defineConfig } from 'drizzle-kit';
    export default defineConfig({
      dialect: 'sqlite',
      schema: './libs/api/db/schema/src/infrastructure/schema.ts',
      out: './apps/api/migrations',
      dbCredentials: {
        url: process.env['DB_PATH'] ?? 'data/vault.db',
      },
    });
    ```
    Paths are relative to the workspace root, because the targets
    run from there.
  - `apps/api/project.json` targets:
    ```jsonc
    "db-generate": {
      "executor": "nx:run-commands",
      "options": {
        "command": "drizzle-kit generate --config apps/api/drizzle.config.ts"
      }
    },
    "db-migrate": {
      "executor": "nx:run-commands",
      "options": {
        "command": "drizzle-kit migrate --config apps/api/drizzle.config.ts"
      }
    }
    ```
  - **Initial migration without tables:**
    ```bash
    pnpm nx run api:db-generate -- --custom --name=init
    ```
    This commit adds a `0000_init` migration that creates nothing. It
    creates `migrations/meta/_journal.json`; without it, both
    `drizzle-kit migrate` and Drizzle's runtime `migrate()` fail on
    an empty folder. That would break the e2e `webServer` (C47) and
    the test helper (C46) until feature 1 adds the first table.
    **verify:** that this is still true for your drizzle-kit
    version. If an empty folder works, drop the init migration.

    `--custom` writes a `0000_init.sql` that holds only a comment,
    and for SQL without a statement better-sqlite3 throws
    `The supplied SQL string contains no statements`, so `migrate()`
    would fail on that file. Replace the comment with a no-op:
    ```sql
    -- Baseline: the schema has no tables yet.
    SELECT 1;
    ```
  - `drizzle.config.ts` is outside `src/`. Add it to the api's
    `tsconfig.app.json` `exclude` and give it its own
    `apps/api/tsconfig.tools.json`, which extends
    `../../tsconfig.api.json` and includes only `drizzle.config.ts`,
    so it still gets linted and typechecked:
    - add `{ "path": "./tsconfig.tools.json" }` to the `references`
      in `apps/api/tsconfig.json`, which is how ESLint's project
      service finds the file;
    - add `tsc --noEmit -p tsconfig.tools.json` to the api's
      `typecheck` commands.

    **⚠ Corrected (2026-11-22):** this also offered "or rely on
    ESLint's `allowDefaultProject` from C13". That route doesn't
    work: C13's patterns are resolved from the workspace root and
    can't contain `**`, so they only match files at the root, and
    `allowDefaultProject` never adds a file to `typecheck`.
- **Verify:**
  - Run:
    ```bash
    pnpm nx run api:db-migrate
    ```
    Succeeds against `data/vault.db`.
  - Then `sqlite3`, or `node -e` with better-sqlite3, shows a
    `__drizzle_migrations` table with 1 row.
  - **Lint and typecheck smoke:** temporarily add
    `export const broken: number = 'a';` to `drizzle.config.ts`.
    `pnpm nx typecheck api` must fail on it, and `pnpm nx lint api`
    must lint the file without a "was not found by the project
    service" error. Revert.
  - `GREEN`
- **Commit:**

  ```text
  build(api): add drizzle-kit migration targets

  Add db-generate and db-migrate targets and an initial migration that
  creates no tables. The migrator needs a journal file, which an empty
  migrations folder does not have, and better-sqlite3 rejects SQL
  without a statement, so the migration runs a no-op SELECT.
  ```

### C27 — Health endpoint [TDD]

- **Do:**
  - `apps/api/src/app/health.controller.ts`: `@Controller('health')`,
    `@Get()`. It runs `db.get(sql\`select 1 as ok\`)` and returns
    `{ status: 'ok' }`.
  - Response schema: `createZodDto(z.object({ status: z.literal('ok') }))`
    so it shows up in OpenAPI.
  - Delete the generated `AppController`/`AppService` "Hello" pair
    and update the C20 test to hit `/api/health` instead.
  - **Test first:** with a temp DB, `GET /api/health` returns 200
    `{ status: 'ok' }`.
- **Verify:**
  - `GREEN`
  - Run:
    ```bash
    pnpm nx run-many -t serve -p api web
    ```
    Then:
    ```bash
    curl http://localhost:4200/api/health
    ```
    Returns `{"status":"ok"}`. That proves the proxy works.
- **Commit:**

  ```text
  feat(api): add health endpoint with database ping

  GET /api/health runs SELECT 1 and reports ok. It lives in the app as a
  technical endpoint, so it needs no feature or contract library.
  ```

### C28 — Scaffold the local Nx plugin

- **Do:**
  ```bash
  pnpm nx add @nx/plugin
  pnpm nx g @nx/plugin:plugin --directory=tools/archkit --name=archkit \
    --importPath=@cbv/archkit --unitTestRunner=vitest --linter=none
  ```
  - The tsconfig extends the base directly, plus
    `"types": ["node"]`, with no decorators: one of C11's two
    exceptions to the overlay rule, because the plugin belongs to no
    side. No tags.
  - Add `"typecheck": {}`.
  - `--linter=none` (C13) also skips the lint rule Nx adds for a
    plugin's JSON files (`@nx/nx-plugin-checks`). C33 covers
    `generators.json` with a spec instead.
- **Verify:** `GREEN`
- **Commit:**

  ```text
  build(archkit): scaffold local nx plugin

  The plugin will hold the feature and layer generators, the
  module-boundary canaries and the commit scope helper.
  ```

### C29 — Canary harness [TDD]

This is the hardest commit in the bootstrap. Timebox it as a
spike, then clean up.

Enforcing module boundaries needs a **real Nx project graph**, and
committing illegal imports into real libs would break lint. So the
canaries run in a **temporary fixture workspace**.

> **Where the boundary rules live.** The canary test and the root
> ESLint config use the **same** rules object, so they can't drift.
> `eslint/module-boundaries.mjs` exports the Nx depConstraints, the
> eslint-plugin-boundaries settings and rules, and the
> restricted-import overrides. The per-feature constraints live in
> `eslint/feature-constraints.json`, which the generator edits as
> JSON (`updateJson`) instead of rewriting JavaScript.
> `eslint.config.mjs` imports both.

- **Do:**
  - `eslint/module-boundaries.mjs`: exports `boundaryConfig`, a
    flat-config array. For now it contains only the
    `@nx/enforce-module-boundaries` rule with `depConstraints: []`.
    `eslint.config.mjs` spreads it.
  - **Cache inputs for `eslint/`.** Every project's lint result and
    the canary results now depend on the files in `eslint/`:
    - in `nx.json`, add `"{workspaceRoot}/eslint/**/*"` to
      `targetDefaults.lint.inputs` (C09);
    - in `tools/archkit/project.json`, give the `test` target
      `"inputs": ["default", "^production", "{workspaceRoot}/eslint/**/*"]`.
      A project's own setting replaces the target default, so it
      repeats C09's two entries.

    A change in `eslint/` then invalidates those cached results, and
    `nx affected` runs them again: Nx marks a project as touched when
    a changed file matches one of its `{workspaceRoot}/…` inputs.

    **⚠ Corrected (2026-11-22):** the plan had no such inputs. C09's
    `lint` inputs list only `eslint.config.mjs`, so a rule change in
    `eslint/` could replay an old green lint or canary result.
  - `tools/archkit/src/canary/fixture/`, holding static files and
    **excluded** from the real graph via `.nxignore` (add
    `tools/archkit/src/canary/fixture`):
    - `nx.json` (minimal), `package.json`, `tsconfig.base.json`
      with the fixture `paths`
    - fixture projects laid out like real ones: a `project.json`
      with the same three-tag vocabulary, plus one
      `src/<layer>/index.ts` per layer and a `paths` alias for
      each. At least:
      - `web/collection/a` with
        `src/{domain,application,infrastructure,presentation}`
      - `web/collection/b` with `src/{application,presentation}`
      - `api/collection/a` with
        `src/{domain,application,infrastructure}`
      - `common/collection/a` with `src/infrastructure`
      - `common/core/types` with `src/domain`
      - `web/core/ui` with `src/presentation`
      - `api/db/schema` with `src/{infrastructure,testing}`
  - `tools/archkit/src/canary/run-canary.ts`:
    1. Copy the fixture to `<root>/tmp/canary-<random>/`. It sits
       inside the repo so that `node_modules` resolves; `tmp/` is
       gitignored.
    2. Write an `eslint.config.mjs` there that imports the **real**
       `eslint/module-boundaries.mjs` by absolute path, with TS
       parsing but no type-aware rules.
    3. Write the case's source file.
    4. Run `nx show projects` with `NX_DAEMON=false` to build the
       graph.
    5. **Spawn**
       `node <root>/node_modules/eslint/bin/eslint.js --format json <file>`
       with `cwd` set to the temp dir. It has to be a child
       process, because Nx caches the workspace root from `cwd` at
       import time.
    6. Return the messages.
  - `canary.spec.ts`, as a table of cases
    `{ name, from, importText, expectRule, expectMessageIncludes }`.
    This commit has a single sentinel case: an illegal import that
    the **empty** constraints can't catch. Mark it `it.fails` so
    the harness is proven to report "no error". The real cases
    arrive with C30–C32.
  - Give the canary spec a long timeout (e.g. 60 s). Also give it
    its own Vitest `include` group, so `nx test archkit` still runs
    it and you can run it alone with `-t canary`.
- **Verify:**
  ```bash
  pnpm nx test archkit
  pnpm nx show projects --affected --files=eslint/module-boundaries.mjs
  ```
  The test is green; the harness runs end to end. The second command
  lists `archkit` and every project with a `lint` target.
- **Commit:**

  ```text
  test(archkit): add boundary canary harness

  Boundary rules need a real Nx project graph, and illegal imports cannot
  be committed to real libraries.

  The harness copies a fixture workspace to tmp/ and runs ESLint there
  with the shared boundary config, so a misconfigured rule fails a test
  instead of passing silently.

  Lint and the canary tests list eslint/ as a cache input, so a rule
  change runs them again instead of replaying a cached result.
  ```

### C30 — Side constraints and layer rules [TDD]

Two tools, split by level (ADR-0007):

- **Nx tags** constrain imports between **projects**: side, scope
  and feature.
- **eslint-plugin-boundaries** constrains imports between **layer
  folders**, wherever they are: across libraries through an alias,
  and inside one library through a relative import, which Nx can't
  see.

> **Package note.** This targets `eslint-plugin-boundaries` v7.
> `boundaries/element-types`, `boundaries/entry-point` and
> `boundaries/external` are unified into a single
> `boundaries/dependencies` rule (the old names still work but are
> deprecated), and the `mode: 'folder'` element-descriptor option is
> deprecated too — `folder` is now the only mode, so just omit it.
> `boundaries/no-unknown-files` and `boundaries/include` are
> unaffected. The flat `{ type: '…' }`/`internalPath: '…'` selector
> shape used below is itself the older, pre-v7 form of a `from`/`to`
> matcher; v7.2.0 documents a nested form (`element: { type: '…' }`,
> `module: { origin: 'external', source: '…' }`,
> `file: { category: '…' }`) and renames `internalPath` to
> `fileInternalPath`. The flat form still works (kept for backward
> compatibility) but may warn. **verify:** the installed version's
> docs for the current selector shape, and switch to it if the flat
> form warns.

- **Do:**
  - Install:
    ```bash
    pnpm add -D eslint-plugin-boundaries eslint-import-resolver-typescript
    ```
  - **Canaries first.** Each one must be red before its rule exists:
    - sides (Nx): web → api, api → web, common → web, common → api
    - layers inside one library (boundaries, relative imports in
      `web/collection/a`): domain → application, application →
      infrastructure, presentation → infrastructure, presentation →
      domain, infrastructure → presentation
    - layers across libraries (boundaries, alias imports): api/a
      application → api/db/schema infrastructure; web/a
      presentation → common/a infrastructure
    - a file outside any layer folder (`src/utils/x.ts`):
      `no-unknown-files`
    - a deep import that skips a layer's `index.ts`: web/a
      presentation → `../application/x` (relative), and api/a
      infrastructure →
      `@cbv/common/collection/a/infrastructure/x` (alias) — both
      caught by `dependencies`, since entry-point enforcement is
      now folded into it
  - Then fill `eslint/module-boundaries.mjs`:
    - **Nx** `depConstraints`: the side table, plus apps, which may
      import anything. Layer rules aren't Nx tags, because a project
      holds several layers; the boundaries rules below cover them.
      ```js
      [
        { sourceTag: 'side:web',
          onlyDependOnLibsWithTags: ['side:web', 'side:common'] },
        { sourceTag: 'side:api',
          onlyDependOnLibsWithTags: ['side:api', 'side:common'] },
        { sourceTag: 'side:common',
          onlyDependOnLibsWithTags: ['side:common'] },
        { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['*'] },
      ]
      ```
    - **boundaries** `settings`:
      ```js
      const capture = ['side', 'scope', 'feature'];
      const layer = (type) => (
        { type, pattern: `libs/*/*/*/src/${type}`, capture }
      );
      export const boundariesSettings = {
        'boundaries/include': ['libs/*/*/*/src/**'],
        'boundaries/ignore': ['libs/*/*/*/src/test-setup.ts'],
        'boundaries/elements': [
          'domain', 'application', 'infrastructure', 'presentation',
          'testing',
        ].map(layer),
        'import/resolver': { typescript: { project: 'tsconfig.base.json' } },
      };
      ```
      Apps are outside `boundaries/include`, so they stay free to
      import anything. `boundaries/ignore` covers the Vitest setup
      file that Nx puts directly under `src/` in every web lib (C23
      generated one for core-ui): it belongs to no layer, so
      `no-unknown-files` would report it.
    - **boundaries** rules:
      - `boundaries/dependencies`, `default: 'disallow'`. Each
        `allow` policy's `to` matcher adds `internalPath: 'index.ts'`,
        so crossing into another element is only ever legal through
        that element's public API — this is the old `entry-point`
        rule's job, folded in here (same-element imports are exempt
        by default via `checkInternals: false`, so files inside one
        layer folder still import each other directly). The layer
        table, as policies:
        ```js
        policies: [
          { from: { type: 'domain' },
            allow: { to: { type: 'domain', internalPath: 'index.ts' } } },
          { from: { type: 'application' },
            allow: { to: { type: 'domain', internalPath: 'index.ts' } } },
          { from: { type: 'infrastructure' },
            allow: { to: {
              type: ['domain', 'application', 'infrastructure'],
              internalPath: 'index.ts',
            } } },
          { from: { type: 'presentation' },
            allow: { to: {
              type: ['application', 'presentation'],
              internalPath: 'index.ts',
            } } },
          { from: { type: 'presentation' },
            allow: { to: {
              type: 'domain',
              captured: { side: 'common', scope: 'core', feature: 'types' },
              internalPath: 'index.ts',
            } } },
          { from: { type: '*' },
            allow: { to: { type: 'testing', internalPath: 'index.ts' } } },
          { from: { type: 'testing' },
            allow: { to: { type: '*', internalPath: 'index.ts' } } },
        ]
        ```
        `every layer → testing, and testing → every layer` — C46
        then limits `testing` imports to spec files. The second
        presentation policy is presentation's one way into a domain
        folder: the shared types in `libs/common/core/types` (branded
        IDs and the like). A feature's own domain stays off limits.

        **⚠ Corrected (2026-11-22):** the legal canary "any layer →
        core types domain" contradicted the presentation policy,
        which allowed only application and presentation. Decided on
        2026-11-22, to be revisited if it proves too loose:
        presentation may import the shared core-types domain, but not
        its own feature's domain.
      - `boundaries/no-unknown-files`: every file under `src/` sits
        in a layer folder or in `testing/`. This is the "everything
        must be under a layer" rule.
    - Infrastructure → infrastructure and presentation →
      presentation are legal at the layer level. The Nx feature
      constraints (C36) narrow them to the feature's own contract,
      `api/db/schema` and core UI.
    - Which layers a side may have (no api presentation; common
      holds only the contract and core domain) isn't an import
      rule. The generator validates it (C33), and so does the
      consistency test (C36).
  - Add **legal** canaries too (they must produce **no** error), so
    the rules aren't simply over-blocking:
    - web/a presentation → web/a application (relative)
    - api/a infrastructure → common/a infrastructure
    - api/a infrastructure → api/db/schema infrastructure
    - any layer → core types domain, presentation included
    - web/a presentation → `../application` (relative, resolves to
      `index.ts`)
    - web/a `src/test-setup.ts`: no `no-unknown-files` error
- **Verify:**
  ```bash
  pnpm nx test archkit
  ```
  - `GREEN` on the real workspace. The real libs from C23–C24 must
    still lint clean.
- **Commit:**

  ```text
  build(repo): enforce side and layer boundaries

  Nx tags constrain imports between projects by side. Layers are folders
  inside a library, so eslint-plugin-boundaries constrains imports between
  layer folders, including relative imports within one library. It also
  rejects files outside a layer folder, except the Vitest setup file, and
  deep imports that bypass a layer's index.ts.

  Canaries prove that each illegal import is reported and that the legal
  ones are not.
  ```

### C31 — Purity bans [TDD]

- **Do:** canaries first. One per purity rule:
  - domain importing `@angular/core`, `@nestjs/common`,
    `drizzle-orm`, `better-sqlite3`, `zod`, `node:fs` or `rxjs`
  - api application importing `@nestjs/common`, `drizzle-orm` or
    `zod`
  - web application importing `@angular/common/http`,
    `@angular/router`, `@angular/material/button` or `zod`
  - presentation importing `@angular/common/http` or `zod`
  - common importing `@angular/core` or `node:path`
  - common contract importing `zod`: **legal**
  - web application importing `@angular/core`: **legal**

  Then add the bans at the level they belong to:
  - **Per layer:** more `boundaries/dependencies` policies (not the
    deprecated `boundaries/external` rule C30 just moved away from),
    disallowing a `module: { origin: 'external', source: '…' }`
    target. Put the side in `captured`, not as a sibling of `type`:
    a flat `{ type, side }` object silently drops the unrecognized
    `side` key instead of filtering by it, per
    `@boundaries/elements`' selector reference, which only
    recognizes `type`, `types`, `path`, `captured`, `parent`,
    `fileInternalPath` and `category` on an element selector. E.g.:
    ```js
    {
      from: { type: 'application', captured: { side: 'api' } },
      disallow: { to: { module: {
        origin: 'external',
        source: ['@nestjs/*', 'drizzle-orm', 'drizzle-orm/*',
          'better-sqlite3', 'zod', 'node:fs', 'node:fs/*'],
      } } },
    }
    ```
  - **Per side:** the `side:common` row stays an Nx
    `bannedExternalImports` on the `side:common` tag, because it
    applies to the whole project.

  For the core-presentation row ("no services"), add a canary for
  `@angular/common/http`. "No services" itself is a review rule, so
  write it into AGENTS.md (C68) rather than ESLint.
- **Verify:** canaries plus `GREEN`.
- **Commit:**

  ```text
  build(repo): ban framework imports in pure layers

  Domain, application and common code may not import frameworks, the ORM,
  the database driver, zod or node built-ins. Layer bans are boundaries
  rules per layer folder, the common side ban is an Nx tag rule. Each ban
  has a canary.
  ```

### C32 — RouterLink-only presentation [TDD]

- **Do:**
  - Canaries:
    - presentation importing `Router` or `ActivatedRoute` from
      `@angular/router`: error
    - presentation importing `RouterLink`: no error
  - Add an override in `module-boundaries.mjs` for
    `libs/web/*/*/src/presentation/**/*.ts`:
    ```js
    'no-restricted-imports': ['error', {
      paths: [{
        name: '@angular/router',
        allowImportNames: ['RouterLink'],
        message:
          'Presentation may only use RouterLink; pages own ' +
          'navigation (ADR-0006).',
      }],
    }]
    ```
  - **verify:** that the installed ESLint supports
    `allowImportNames` in `paths` (ESLint ≥ 9.x). If it doesn't,
    stop and raise it.
- **Verify:** canaries plus `GREEN`.
- **Commit:**

  ```text
  build(repo): allow only routerlink in presentation

  Pages own navigation, so presentation code may import only the
  RouterLink directive from @angular/router. A canary checks both the ban
  and the allowed import.
  ```

### Generator series (C33–C41)

All generator work happens in `tools/archkit/src/generators/`.
Tests use `createTreeWithEmptyWorkspace()` and assert on the tree.
Every commit is **[TDD]**. Keep one internal function per concern,
e.g. `validateOptions`, `createFeatureLib`, `addLayerFolder`,
`addFeatureConstraint`, `addPage`, `registerApiModule`, so that
`layer` (C41) can reuse `addLayerFolder` and the validation.

#### C33 — `feature` generator: schema and validation [TDD]

- **Do:**
  ```bash
  pnpm nx g @nx/plugin:generator \
    --path=tools/archkit/src/generators/feature/generator \
    --name=feature
  ```
  - `schema.json`/`schema.d.ts`:
    - `scope`: enum `collection | covers | core | db`
    - `name`: kebab-case, regex-validated
    - `side`: enum `both | web | api`
    - `layers`: array of `domain`, `application`, `infrastructure` or
      `presentation`
  - Test cases. Each throws a clear message.
    - web without application+presentation
    - api without application+infrastructure
    - presentation on the api side (`side=api`, or `side=both`
      where api gets presentation)
    - a duplicate feature (a project with tag
      `feature:<scope>-<name>` already exists)
    - a non-kebab name
  - With `side=both`, the layer set applies **per side**: api gets
    the intersection with {domain, application, infrastructure},
    and presentation goes to web only. Write that rule into the
    schema description.
  - **Manifest spec**, `tools/archkit/src/manifest.spec.ts`. The
    generator tests call the generator function directly, so nothing
    else reads `generators.json`. For every entry, the spec checks
    that the `schema` file exists and that the `factory` module
    exports a function (the default export, or the name after `#`).
    It also checks that every folder in `src/generators/` has an
    entry. **Drill (not committed):** point a `factory` at a missing
    file; the spec must fail. Revert.
- **Commit:**

  ```text
  feat(archkit): validate feature options

  Reject features that miss the minimum layers of a side, put presentation
  on the api side, reuse an existing feature name or use a name that is
  not kebab-case.

  A spec checks that every entry in generators.json points at real files,
  because the generator unit tests never go through that manifest.
  ```

#### C34 — `feature`: create the feature libs [TDD]

- **Do:**
  - For every side (`createFeatureLib`):
    - project name `<side>-<scope>-<feature>`
    - directory `libs/<side>/<scope>/<feature>`
    - tags `side:…, scope:…, feature:<scope>-<feature>`
    - tsconfig `extends` the right overlay; for web, without the
      `skipLibCheck: true` that Nx writes (C16)
    - `"typecheck": {}`
    - the generated `src/index.ts` and `src/lib/` deleted (the C23
      library layout, ADR-0006)
  - For every layer of that side (`addLayerFolder`):
    - `src/<layer>/index.ts` with `export {};`
    - alias `@cbv/<side>/<scope>/<feature>/<layer>` → that file, in
      `tsconfig.base.json`
  - Library kind per side:
    - **web:** `@nx/angular:library` for the whole library, because
      application and presentation need Angular (signals, `inject`,
      `TestBed`). Web domain's purity comes from the C31 bans, no
      longer from a separate non-Angular project.
    - **api:** `@nx/js:library`, with `unplugin-swc` in its Vitest
      config. Every api feature has infrastructure (the minimum
      set), so every api lib needs it.
    - **common:** `@nx/js:library`
  - Wrap Nx's own `libraryGenerator`s instead of copying templates,
    so `nx migrate` keeps the output current. Call them with the
    options of the hand-made libs: `linter: 'none'` (C13) and
    `unitTestRunner: 'vitest-analog'` for web (C23) or `'vitest'`
    for api and common (C24). Post-process tsconfig, tags, the layer
    folders and aliases, and delete the samples.
  - Tests:
    - snapshot the created projects for `side=both` with all
      layers: 2 projects (web, api) with 4 + 3 layer folders and 7
      aliases — presentation is web-only, so web gets all four
      layers and api gets the three-layer intersection; the common
      contract lib arrives in C35;
    - assert tags, aliases and `extends` for each side, that no
      project gets an `eslint.config.mjs`, and that no web
      project's tsconfig sets `skipLibCheck`.
- **Commit:**

  ```text
  feat(archkit): generate feature libraries

  Create one library per side, with a folder and a path alias for each
  requested layer under src/, three tags and the side tsconfig overlay.

  Nx's own library generators do the scaffolding, so nx migrate keeps the
  output current.
  ```

#### C35 — `feature`: the common contract lib [TDD]

- **Do:**
  - `side=both` also creates `libs/common/<scope>/<feature>` (tags
    `side:common`, `scope:…`, same `feature:` tag) with a single
    `src/infrastructure/` folder, alias
    `@cbv/common/<scope>/<feature>/infrastructure`. It holds a
    `<feature>.contract.ts` stub with a comment and `export {};`.
    The stub has no statements, so a fresh lib meets the 100 percent
    threshold (C37). It doesn't import `zod` yet, because an unused
    import fails `noUnusedLocals`.
  - One-sided features don't get one.
  - Tests cover both paths.
- **Commit:**

  ```text
  feat(archkit): generate the contract lib

  A feature that exists on both web and api gets a common library whose
  infrastructure folder holds its Zod contract. One-sided features do not.
  ```

#### C36 — `feature`: feature-isolation constraint [TDD]

- **Do:**
  - Append
    ```json
    {
      "sourceTag": "feature:<scope>-<feature>",
      "onlyDependOnLibsWithTags": [
        "feature:<scope>-<feature>", "scope:core", "scope:db"
      ]
    }
    ```
    to `eslint/feature-constraints.json` (C29). Keep it sorted and
    deduplicated.
  - **Backfill** entries for `feature:core-ui` and
    `feature:db-schema`. `feature:core-types` has none yet: that
    library isn't created at bootstrap (the "Where shared domain
    types live" note above).
  - `module-boundaries.mjs` spreads the JSON into `depConstraints`.
  - **`archkit` depends on every library.** The consistency test
    below reads the real libraries, so add
    `"implicitDependencies": ["tag:side:*"]` to
    `tools/archkit/project.json`. Every library has a `side:` tag and
    no app does, so `archkit` now depends on each library: a library
    change marks `archkit` as affected, and its `test` hash includes
    the libraries' files through `^production`.

    **⚠ Corrected (2026-11-22):** the plan had no such dependency, so
    `nx affected` (CI) skipped `archkit` on a PR that only changed
    libraries, and a cached consistency result could hide a broken
    library.
  - Tests:
    - the generator appends an entry
    - **consistency test**, reading every `libs/**/project.json` in
      the *real* workspace. It asserts that:
      - each `feature:` tag has an entry;
      - every lib carries exactly one tag on each of the three
        axes `side`, `scope` and `feature`;
      - every folder under a lib's `src/` is a layer allowed on its
        side (no api presentation; common holds infrastructure,
        and domain only in core), or `testing`;
      - every layer folder has its alias, and every alias points at
        an existing `index.ts`.
  - Canaries:
    - web/a → web/b: error
    - web/a presentation → web/core/ui presentation: no error
- **Verify:**
  ```bash
  pnpm nx show projects --affected --files=libs/web/core/ui/project.json
  ```
  Lists `archkit` next to `web-core-ui`.
- **Commit:**

  ```text
  feat(archkit): add feature isolation rules

  Nx tags cannot express "the same feature as me", so the generator adds
  one constraint per feature to eslint/feature-constraints.json.

  A consistency test checks that every feature tag in the workspace has
  its entry, that every library carries all three tags, and that its
  layer folders are allowed on its side and have their aliases.

  archkit now depends on every library, so that test runs again
  whenever one changes, under nx affected too.
  ```

#### C37 — `feature`: per-layer coverage thresholds [TDD]

- **Do:**
  - The generated Vitest config gets (`vitest.config.mts` for api and
    common libs; web libs keep the `vite.config.mts` that Nx generates
    for Angular):
    - `coverage.enabled: true`, `provider: 'v8'`
    - `coverage.include: ['src/**/*.ts']`. Vitest reports only the
      files that tests import, so without `include` an untested file
      would pass its threshold unseen. With it, the file counts as
      uncovered. **verify:** that a fresh lib, whose files are all
      barrels, still passes (X4 runs one).
    - one glob threshold per layer folder the lib has, and no
      global threshold:
      ```ts
      const layerThreshold = {
        lines: 100, branches: 100, functions: 100, statements: 100,
      };
      thresholds: {
        'src/domain/**': layerThreshold,
        'src/application/**': layerThreshold,
        'src/infrastructure/**': layerThreshold,
        'src/presentation/**': layerThreshold,
      }
      ```
      **verify:** glob-keyed thresholds at the installed Vitest
      version.
    - `coverage.exclude: ['src/testing/**', 'src/*/index.ts', '**/*.spec.ts']`
    - `passWithNoTests: true`, since a fresh lib has no code
  - `addLayerFolder` adds the matching threshold entry, so the
    `layer` generator (C41) gets it for free.
  - Tests check the `include` and the threshold value per layer
    folder.
- **Commit:**

  ```text
  feat(archkit): write coverage thresholds

  Every layer folder requires 100 percent coverage, each as a glob
  threshold in the library's Vitest config. Files that no test imports
  count as uncovered. Test helpers and barrel files are excluded.
  ```

#### C38 — `feature`: test-helper boundary in generated libs [TDD]

- **Do:**
  - In generated libs, `tsconfig.lib.json` excludes
    `src/testing/**` and `tsconfig.spec.json` includes it. Libs get
    no `src/testing/` folder until one is needed.
  - Test: the exclusion is present.
- **Commit:**

  ```text
  feat(archkit): keep test helpers out of lib

  Generated libraries exclude src/testing from the library tsconfig and
  include it in the spec tsconfig, so helpers never end up in a build.
  ```

#### C39 — `feature`: web page stub and lazy route [TDD]

- **Do:**
  - When the web side has presentation:
    - create `apps/web/src/app/pages/<scope>-<feature>.page.ts`: a
      standalone, OnPush, `export default` component with no
      logic, and a comment pointing to the "pages bind only" rule
    - insert this route into `app.routes.ts`:
      ```ts
      {
        path: '<feature>',
        loadComponent: () => import('./pages/<scope>-<feature>.page'),
      }
      ```
  - Use the TypeScript compiler API or `@phenomnomnominal/tsquery`
    to find the `routes` array literal; don't use regex. If the
    array isn't found, fail loudly.
  - The path is a placeholder. URLs belong to the app, so you'll
    edit it.
  - Tests:
    - the page exists
    - the route is inserted once
    - re-running doesn't duplicate it (that's rejected anyway by C33)
- **Commit:**

  ```text
  feat(archkit): generate page and lazy route

  When a feature has web presentation, add an empty composition page under
  apps/web/src/app/pages and a lazy route to it.

  The route path is a placeholder, because URLs belong to the app.
  ```

#### C40 — `feature`: api module registration [TDD]

- **Do:**
  - When the api side has infrastructure:
    - create
      `libs/api/<scope>/<feature>/src/infrastructure/<feature>.module.ts`,
      an empty `@Module({})` class `<PascalFeature>Module`
    - export it from `src/infrastructure/index.ts`
    - add it to the `imports` array of `AppModule` in
      `apps/api/src/app/app.module.ts`, along with the import
      statement
    - create `<feature>.module.spec.ts` next to the module, which
      compiles a testing module (`Test.createTestingModule`) that
      imports the class. Without it the module is an untested file,
      and a fresh lib would fail its coverage threshold (C37).
  - Tests: the module file and its spec are created and `AppModule`
    is updated.
- **Commit:**

  ```text
  feat(archkit): register api feature module

  When a feature has api infrastructure, create an empty Nest module for
  it, with a spec that compiles it, and import that module in AppModule.
  ```

#### C41 — The `layer` generator [TDD]

- **Do:**
  ```bash
  pnpm nx g @cbv/archkit:layer --feature=<scope>-<feature> \
    --side=web|api --layer=<layer>
  ```
  - It validates that:
    - the feature exists on that side
    - the layer is missing
    - the layer is allowed on that side (no api presentation)
  - It reuses `addLayerFolder`: a new `src/<layer>/` folder in the
    existing library, with its alias and coverage threshold. No new
    project is created, and it doesn't touch the feature
    constraint, which already exists. Only the optional layers can
    be missing: `domain` and `infrastructure` on web, `domain` on
    api. C33 makes the others the minimum set.

    **⚠ Corrected (2026-11-22):** this also said that a new web
    presentation layer gets the page and route (C39) and a new api
    infrastructure layer gets the module (C40). Neither can happen:
    C33 makes presentation mandatory on web and infrastructure
    mandatory on api, so those layers are never missing.
  - Tests for each rule.
- **Commit:**

  ```text
  feat(archkit): add layer generator

  Add a missing optional layer folder to an existing feature library
  later, with the same validation as the feature generator. Only
  optional layers can be missing, so no page or module wiring is needed.
  ```

### X4 — Phase 4 exit check (throwaway branch, nothing merged)

```bash
git switch -c spike/sandbox
pnpm nx g @cbv/archkit:feature --scope=collection --name=sandbox --side=both \
  --layers=domain,application,infrastructure,presentation
pnpm nx run-many -t lint typecheck test -p "tag:feature:collection-sandbox"
pnpm nx run-many -t build -p web api
pnpm nx test archkit # consistency test sees the sandbox entry

# serve never exits: run it, then curl from a second terminal, then stop it
pnpm nx run-many -t serve -p api web
curl http://localhost:4200/api/health # {"status":"ok"}

# -m is fine here: this commit is thrown away with the branch
git add -A
git commit -m "chore(repo): add throwaway sandbox feature" \
  -m "Exit check for phase 4. This branch is deleted right after."
git switch main
git branch -D spike/sandbox
```

Expected:

- 3 sandbox libs (web, api, common) with 8 layer folders between them, all green
- the canaries green (they run inside `nx test archkit`)
- `/api/health` reachable through the proxy

If anything is red, the fix goes on `main` as a normal commit, and
you repeat the check.

### C42 — ADR-0006 to ADR-0009

- **Do:** write four ADRs, each with its *Considered options*.
  - **0006: four-layer architecture.** Sides; one library per
    feature and side, with the layers as `src/<layer>/` folders
    (rather than one library per layer, because a library is the
    feature and holds up to four layers); 1:1
    mirroring; optional layers with minimums; no feature→feature
    imports; app-owned routing; composition pages; RouterLink-only
    presentation; link-builder inputs; the gateway pattern for
    future backend services (`apps/api` is the only backend the
    web app calls; other services are separate apps called by
    `api` over HTTP, tagged `side:service`, and none exist yet).
  - **0007: module boundaries.** Nx tags on three axes (side,
    scope, feature) between projects, and the side table including
    the reserved `side:service` row; eslint-plugin-boundaries for
    the layer rules between folders, with each layer reachable
    only through its `index.ts` (accepting the cost of two
    enforcement tools); the effective-rules intersection;
    presentation's one domain exception, the shared
    `common/core/types`; the purity bans and where each lives;
    `eslint/module-boundaries.mjs` + `feature-constraints.json`;
    the canary harness design.
  - **0008: naming and generators.** `common`/`core`/`db`; project
    name `<side>-<scope>-<feature>`, one alias per layer
    `@cbv/<side>/<scope>/<feature>/<layer>`, commit scopes;
    `@cbv`; the untagged plugin, whose generators are the only way to
    create libraries and layers; where shared domain types live
    (`libs/common/core/types`, alias
    `@cbv/common/core/types/domain`, created with feature 1).
  - **0009: Angular frontend.** The Angular version from C16;
    zoneless, signals, Material M3, no SSR, `httpResource` in
    infrastructure only.
- **Commit:**

  ```text
  docs(adr): add ADR-0006 to ADR-0009 on architecture

  Record the four-layer architecture with layers as folders in one library
  per feature and side, the gateway pattern for future backend services,
  the module boundaries with their canaries, the naming conventions and
  the Angular frontend choices.
  ```

### C43 — ADR-0010 to ADR-0012

- **Do:**
  - **0010: NestJS on Express.** Nest's decorator flags only in
    `tsconfig.api.json` (Angular's `experimentalDecorators` lives in
    `tsconfig.web.json`); `module: preserve` + webpack (C18);
    `useFactory` wiring; the value-import rule; the health
    endpoint as a composition-root exception; and the Nest 11.x
    pin (`nestjs-zod` caps its peer range at `^11`; revisit once
    it supports Nest 12).
  - **0011: API contract.** Zod in `common/…/infrastructure`;
    nestjs-zod; OpenAPI at `/api/docs`.
  - **0012: SQLite + Drizzle + better-sqlite3.** One schema lib;
    the `DATABASE` token; migrations in `apps/api/migrations`; the
    init migration (C26); the FK and WAL pragmas; DB_PATH and
    COVERS_DIR defaults; better-sqlite3 prebuild policy.
- **Commit:**

  ```text
  docs(adr): add ADR-0010 to ADR-0012 on backend

  Record NestJS on Express with its 11.x pin, the Zod API contract, and
  SQLite with Drizzle, including the initial migration and the foreign key
  pragma.
  ```

**Exit check:** X4 passes.

---

## Phase 5 — Test infrastructure

### C44 — Coverage on the existing projects

- **Do:**
  - Apply the C37 coverage config (`coverage.enabled`, `include`,
    `exclude` and the per-layer thresholds) to the two technical
    libs:
    - core-ui, `src/presentation/**`: 100
    - db-schema, `src/infrastructure/**`: 100. `include` now counts
      `database.ts`, which no test imports yet, so give the lib its
      first spec, `src/infrastructure/index.spec.ts`: the barrel
      exports the `DATABASE` symbol and the `schema` namespace.
  - Apply a flat 80 (lines, branches, functions and statements) to
    `apps/api`, `apps/web` and the plugin. Apps aren't layers, so
    they get no per-layer thresholds. They also keep Vitest's
    default of counting only the files their tests import, because
    entry points such as `main.ts` have no unit tests:
    - `apps/api` and the plugin: `coverage.enabled: true` and
      `coverage.thresholds` in their Vitest config.
    - `apps/web` has no Vitest config, because it runs under the
      Angular unit-test builder (C16). Add this to the `test`
      target's `options` in `project.json` instead:
      ```jsonc
      "coverage": true,
      "coverageThresholds": {
        "statements": 80, "branches": 80, "functions": 80, "lines": 80
      }
      ```
- **Verify:**
  - `GREEN`
  - **Threshold drill (not committed):** set every threshold in
    `apps/api/vitest.config.mts` to `101`. Run:
    ```bash
    pnpm nx test api
    ```
    Must fail on the threshold. Revert. (An untested `if` branch is
    no reliable drill here: a small app stays above 80 percent.)
- **Commit:**

  ```text
  test(repo): enforce coverage on existing projects

  Give the libraries created before the generator existed the same
  per-layer thresholds the generator writes, and give the apps and the
  plugin a flat 80 percent. No existing project is exempt.

  Untested files now count as uncovered, so db-schema gets its first
  spec.
  ```

### C45 — Angular Testing Library and MSW for web libs

- **Do:**
  - Install:
    ```bash
    pnpm add -D @testing-library/angular @testing-library/dom \
      @testing-library/user-event @testing-library/jest-dom msw
    ```
    `jsdom` is already a devDependency: the Nx generators added it in
    C16 and C23.
  - Generator change [TDD], in the same commit: the `src/test-setup.ts`
    of every web lib gets `import '@testing-library/jest-dom/vitest'`.
    Nx already generates that file, and the `environment: 'jsdom'`
    and `setupFiles` entries in the lib's `vite.config.mts`.
    - Web libs with an **infrastructure** folder also get
      `src/testing/msw-server.ts` (`setupServer()` from `msw/node`,
      with lifecycle helpers for
      `listen({ onUnhandledFrame: 'error' })`, `resetHandlers` and
      `close`) and a `src/testing/index.ts` that re-exports it,
      because the layer rules (C30) only let a layer import `testing`
      through its `index.ts`. **verify:** the `listen` option name at
      the installed MSW version: MSW 3 renamed MSW 2's
      `onUnhandledRequest` to `onUnhandledFrame`.
    - It's per lib, because there are no shared testing libs.
  - Backfill `core-ui` and `apps/web`:
    - `core-ui`: add the same import to its `src/test-setup.ts`.
    - `apps/web` runs under the Angular unit-test builder (C16),
      which runs tests in jsdom by itself and has no Vitest config.
      Create `apps/web/src/test-setup.ts` with the import, and add
      `"setupFiles": ["apps/web/src/test-setup.ts"]` to the `test`
      target's `options`. The builder resolves that path from the
      workspace root.
  - Rewrite the `App` spec with Angular Testing Library (ATL):
    `await render(App)`, then
    `expect(screen.getByRole('main')).toBeInTheDocument()`. That
    exercises the setup file and the matcher types.
- **Verify:** `GREEN`
- **Commit:**

  ```text
  test(web): add testing library and msw to web libs

  Web libraries test components through Angular Testing Library and mock
  HTTP with MSW.

  Each web library with an infrastructure layer owns its MSW server in
  src/testing, because there are no shared testing libraries.
  ```

### C46 — In-memory SQLite testing entry point [TDD]

- **Do:**
  - `libs/api/db/schema/src/testing/index.ts`, with the alias
    `@cbv/api/db/schema/testing` in `tsconfig.base.json`. It exports
    `createTestDatabase(migrationsFolder?)`:
    - `new Database(':memory:')`
    - `pragma('foreign_keys = ON')`
    - `drizzle(sqlite, { schema })`
    - `migrate(db, { migrationsFolder })` (from
      `drizzle-orm/better-sqlite3/migrator`), where `migrationsFolder`
      defaults to `apps/api/migrations`, resolved from
      `import.meta.url`
    - returns `{ db, sqlite, close }`
  - If the folder isn't found, throw an error that names the expected
    path.
  - Spec:
    - `PRAGMA foreign_keys` returns 1
    - `__drizzle_migrations` has as many rows as the journal
    - `close()` closes the connection
    - a `migrationsFolder` that doesn't exist throws that error
  - **Spec-only rule** [TDD, canaries first], added to
    `module-boundaries.mjs`. For non-spec files:
    - `no-restricted-imports` with the pattern `**/testing`. It
      matches any import path that has a `testing` segment:
      `../testing`, `@cbv/api/db/schema/testing`, and also
      `@angular/core/testing` and `@nestjs/testing`.
    - exempt: `**/*.spec.ts` and the files inside `src/testing/`
      themselves
    - ESLint doesn't merge a rule's options across config objects:
      for each file, the last matching object wins. C32's
      presentation override also sets `no-restricted-imports`
      (`paths`), so add this object after the other two, for the
      non-spec presentation files, with both option sets:
      ```js
      {
        files: ['libs/web/*/*/src/presentation/**/*.ts'],
        ignores: ['**/*.spec.ts'],
        rules: {
          'no-restricted-imports': ['error', {
            paths: routerLinkOnly, // C32's array, moved into a const
            patterns: ['**/testing'],
          }],
        },
      }
      ```
  - Canaries:
    - `src/infrastructure/x.ts` importing `../testing`: error
    - a spec importing it: OK
    - a file in `src/testing/` importing the schema `testing` alias:
      OK
    - api infrastructure non-spec importing the schema `testing`
      alias: error
    - web presentation non-spec importing `../testing`: error (the
      C32 canaries must still pass)
  - Apply the C38 tsconfig split by hand to this lib:
    `tsconfig.lib.json` excludes `src/testing/**` and
    `tsconfig.spec.json` includes it. Its coverage already excludes
    it (C44).
- **Verify:** `GREEN`
- **Commit:**

  ```text
  test(db-schema): add in-memory sqlite helper

  createTestDatabase opens an in-memory database with foreign keys on and
  applies the real migrations, so repository tests run against the
  production schema.

  Testing entry points and src/testing may only be imported from spec
  files.
  ```

### C47 — Playwright full stack

> **E2E database isolation.** `webServer` starts **one** api for the
> whole run, so isolation is per run, not per worker: each run gets
> one fresh temporary database. Tests stay parallel-safe by creating
> uniquely named data and never asserting on global counts. Revisit
> this in feature 1's design if it hurts.

- **Do:**
  1. **Protect the real collection.** E2E must never touch
     `data/vault.db`.
     - E2E uses its own ports: api `3100`, web `4300`.
     - Turn `apps/web/proxy.conf.json` into `proxy.conf.mjs`, and
       point `project.json` `serve.options.proxyConfig` at
       `apps/web/proxy.conf.mjs`:
       ```js
       export default {
         '/api': {
           target: process.env['API_URL'] ?? 'http://127.0.0.1:3000',
           secure: false,
         },
       };
       ```
       The dev server loads every proxy file that isn't JSON with
       `import()`, so `.mjs` works.
  2. `apps/web-e2e/playwright.config.mts`, the file Nx generated in
     C16. Replace its content:
     ```ts
     import { mkdtempSync } from 'node:fs';
     import { tmpdir } from 'node:os';
     import { join } from 'node:path';
     import { defineConfig, devices } from '@playwright/test';

     // Set on process.env, so the worker processes that reload this
     // file keep using the same directory.
     const dataDir = process.env['E2E_DATA_DIR'] ??=
       mkdtempSync(join(tmpdir(), 'cbv-e2e-'));

     export default defineConfig({
       testDir: './src',
       fullyParallel: true,
       forbidOnly: !!process.env['CI'],
       retries: process.env['CI'] ? 1 : 0,
       reporter: [['html', { open: 'never' }], ['list']],
       use: { baseURL: 'http://127.0.0.1:4300', trace: 'retain-on-failure' },
       webServer: [
         {
           command: 'pnpm nx run api:db-migrate && pnpm nx serve api',
           env: {
             DB_PATH: join(dataDir, 'vault.db'),
             COVERS_DIR: join(dataDir, 'covers'),
             PORT: '3100',
           },
           url: 'http://127.0.0.1:3100/api/health',
           reuseExistingServer: false,
           timeout: 120_000,
         },
         {
           command: 'pnpm nx serve web --port=4300 --host=127.0.0.1 ' +
             '--excludeTaskDependencies',
           env: { API_URL: 'http://127.0.0.1:3100' },
           url: 'http://127.0.0.1:4300',
           reuseExistingServer: false,
           timeout: 120_000,
         },
       ],
       projects: [
         { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
         ...(process.env['E2E_ALL_BROWSERS']
           ? [
               { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
               { name: 'webkit', use: { ...devices['Desktop Safari'] } },
             ]
           : []),
       ],
     });
     ```
     `reuseExistingServer: false` is deliberate: reusing your dev
     servers would mean testing against your real DB. For the same
     reason the web command passes `--excludeTaskDependencies`:
     `nx serve web` otherwise starts `api:serve` first (C18), which
     would run the real api against `data/vault.db`. `--host` makes
     the dev server listen where `baseURL` points; its default host
     is `localhost`.
  3. Delete the generated `apps/web-e2e/src/example.spec.ts`, which
     expects a "Welcome" heading, and add the smoke spec
     `apps/web-e2e/src/smoke.spec.ts`:
     - the page loads, and `getByRole('main')` and the toolbar title
       are visible
     - `request.get('/api/health')` (through the web proxy) returns
       `{ status: 'ok' }`
  4. ESLint block for `apps/web-e2e/**` in the root config:
     ```bash
     pnpm add -D eslint-plugin-playwright
     ```
     Then add:
     ```js
     {
       ...playwright.configs['flat/recommended'],
       files: ['apps/web-e2e/**/*.ts'],
     }
     ```
  5. Add `api` to `implicitDependencies` in
     `apps/web-e2e/project.json`, where Nx set only `web`. The cached
     `e2e` target (C09) takes its inputs from its dependencies, and
     `nx affected -t e2e` (CI) follows them too, so without it an api
     change would replay a stale green result and skip e2e in CI.
  6. Add `{ "env": "E2E_ALL_BROWSERS" }` to the `inputs` of
     `targetDefaults.e2e` in `nx.json` (C09). Nx hashes an environment
     variable only when it's an input, so without this a run with all
     browsers would be answered from the cached Chromium-only result.
  7. Run:
     ```bash
     pnpm exec playwright install chromium
     ```
     For `E2E_ALL_BROWSERS`, run `pnpm exec playwright install`
     instead: it also installs Firefox and WebKit.
- **Verify:**
  - Run:
    ```bash
    pnpm nx e2e web-e2e
    ```
    Is green.
  - Afterwards, `data/vault.db` is untouched (check its modification
    time) and the temp dir exists.
  - **Lint smoke:** temporarily change the smoke spec's `test(...)`
    to `test.only(...)`; `nx lint web-e2e` must fail on
    `playwright/no-focused-test`. Revert.
- **Commit:**

  ```text
  test(web-e2e): run full-stack smoke test on temp db

  Playwright starts api and web on their own ports against a fresh
  temporary database, so e2e runs never touch the real collection. The dev
  proxy target now comes from API_URL, and serving the web app for the
  tests skips its api:serve dependency, which would use the real database.

  The smoke spec replaces the generated example. Chromium runs by default;
  E2E_ALL_BROWSERS adds Firefox and WebKit and is an input of the cached
  e2e target, so those runs are never answered from the cache.
  ```

### C48 — Stryker

- **Do:**
  - Install:
    ```bash
    pnpm add -D @stryker-mutator/core @stryker-mutator/vitest-runner
    ```
    Vitest 5 needs `@stryker-mutator/vitest-runner` 10.1 or newer:
    10.0 runs no tests per mutant when they sit inside a
    `describe`, so every mutant survives. **verify:** the installed
    version.
  - Root `vitest.mutation.config.mts`:
    ```ts
    import { defineConfig } from 'vitest/config';

    export default defineConfig({
      test: { projects: ['libs/*/*/*'] },
    });
    ```
    Vitest makes every matching folder a project and loads its
    `vitest.config.mts`, or the `vite.config.mts` of a web lib.
    That's every lib: a lib's specs cover all its layer folders,
    and Stryker mutates every layer's files. Stryker's Vitest runner
    works with projects: it adds its setup file to each one and
    merges their mutant coverage.
  - Root `stryker.config.mjs`:
    ```js
    export default {
      testRunner: 'vitest',
      vitest: { configFile: 'vitest.mutation.config.mts' },
      mutate: [
        'libs/*/*/*/src/**/*.ts',
        '!**/*.spec.ts',
        '!**/src/testing/**',
        '!**/src/test-setup.ts',
        '!**/index.ts',
      ],
      reporters: ['html', 'clear-text', 'progress'],
      htmlReporter: { fileName: 'reports/mutation/index.html' },
      thresholds: { break: null },
    };
    ```
    No `break` threshold, because only a report is wanted for now.
    Add one by ADR if you want CI to fail on it.
  - Root `package.json` script: `"mutate": "stryker run"`.
  - Hygiene: `.gitignore` gets `reports/` and `.stryker-tmp/`.
- **Verify:**
  - Run:
    ```bash
    pnpm exec stryker run --dryRunOnly
    ```
    Succeeds. It runs every test once inside Stryker's sandbox,
    which proves the config, the `projects` glob and Stryker's
    setup file work together. `--dryRunOnly` mutates nothing.
  - Run:
    ```bash
    pnpm run mutate
    ```
    Produces an empty `reports/mutation/index.html`. No feature
    code exists yet, and the two existing technical libs
    (`core-ui`, `db-schema`) have no branching logic to mutate.
  - ```bash
    git status # shows neither reports/ nor .stryker-tmp/
    ```
- **Commit:**

  ```text
  test(repo): add stryker for every layer

  Mutation testing checks that the 100 percent coverage of every layer
  comes from assertions that fail when the code changes.

  No feature code exists yet, so this commit only wires up the config; it
  reports real mutants once feature 1 adds some. There is no break
  threshold. Ignore the report and the Stryker sandbox directory.
  ```

### C49 — ADR-0013 to ADR-0015

- **Do:** write three ADRs, each with its *Considered options*.
  - **0013: testing strategy.** The runner each project uses (C16,
    C20, C23): the Angular unit-test builder for `apps/web`,
    `vitest-analog` for web libs, Vitest with SWC for api; Angular
    Testing Library and jest-dom; MSW per web lib; in-memory SQLite
    with the real migrations; coverage: 100 percent per layer
    folder with `coverage.include`, so an untested file counts, and
    a flat 80 for apps and the plugin; `src/testing/` and the
    spec-only rule; Stryker as a report, without a break threshold.
  - **0014: e2e.** Full stack; separate ports, an env-driven proxy
    and a web server started without its `api:serve` dependency;
    `web-e2e` depends on `api`, so its cached result and
    `nx affected` follow api changes; one temp DB per run; chromium
    on PR, all browsers nightly.
  - **0015: TDD with a human approval gate.** The gate: each
    behavioural change is two tasks in `tasks.md`, a *test* task
    and then an *implementation* task; the agent writes the test,
    runs it, shows the **verbatim failing assertion output** and
    **stops**; implementation starts only after explicit approval
    from the maintainer, and silence is not approval; a test that
    passes immediately, or fails only on a compile or import
    error, isn't red yet; refactors, config and docs are exempt;
    one *commit* still carries both test and implementation, so
    every commit stays green. The bootstrap commits marked [TDD]
    already follow red-then-green.
- **Commit:**

  ```text
  docs(adr): add ADR-0013 to ADR-0015 on testing

  Record the testing strategy, the full-stack e2e setup and the TDD
  workflow with its human approval gate.
  ```

**Exit check:**

```bash
pnpm nx run-many -t test
pnpm nx e2e web-e2e
pnpm exec stryker run --dryRunOnly
```

- `nx run-many -t test` prints coverage tables.
- Repeating the C44 threshold drill fails as expected.
- `nx e2e web-e2e` is green.
- The Stryker dry run is green.

---

## Phase 6 — Commit tooling

### C50 — Compute commit scopes from the workspace [TDD]

- **Do:**
  - `tools/archkit/src/lib/commit-scopes.ts`, exporting
    `computeCommitScopes(workspaceRoot: string): string[]`, which:
    - reads `libs/<side>/<scope>/<feature>/` directories with
      `node:fs`
    - produces `<scope>-<feature>`, deduplicated across sides
    - adds the extras `repo`, `ci`, `deps`, `adr`, `openspec`,
      `release`, `web`, `api`, `web-e2e` and `archkit`
    - sorts the result

    The file imports only `node:` modules, because commitlint loads
    it directly (C51).
  - Tests, against a temp dir:
    - an empty `libs/` gives the extras only
    - a feature mirrored on web, api and common gives one scope
    - `libs/web/core/ui` gives `core-ui`
    - files at the feature level are ignored
    - layer folders never become scopes
    - the result is sorted and unique
    - against the **real** workspace, it contains `core-ui` and
      `db-schema` (`core-types` is not in the list yet: that library
      isn't created at bootstrap)
- **Commit:**

  ```text
  feat(archkit): compute commit scopes

  Derive <scope>-<feature> scopes from the folders under libs/,
  deduplicated across sides, plus the fixed extras.

  commitlint uses the list as its scope enum, so a new feature becomes a
  valid scope automatically.
  ```

### C51 — commitlint

- **Do:**
  - Install:
    ```bash
    pnpm add -D @commitlint/cli @commitlint/config-conventional \
      @commitlint/types
    ```
  - `commitlint.config.ts`:
    ```ts
    import { RuleConfigSeverity, type UserConfig } from '@commitlint/types';
    import { computeCommitScopes } from './tools/archkit/src/lib/commit-scopes';

    export default {
      extends: ['@commitlint/config-conventional'],
      plugins: [
        {
          rules: {
            // ADR-0002: "!" needs a "BREAKING CHANGE:" footer
            'breaking-change-footer': ({ header, footer }) => [
              !/^\w*(?:\([^)]*\))?!: /.test(header ?? '') ||
                /^BREAKING[ -]CHANGE: \S/m.test(footer ?? ''),
              '"!" requires a "BREAKING CHANGE: ..." footer',
            ],
          },
        },
      ],
      rules: {
        'breaking-change-footer': [RuleConfigSeverity.Error, 'always'],
        'scope-empty': [RuleConfigSeverity.Error, 'never'],
        'scope-enum': [
          RuleConfigSeverity.Error,
          'always',
          computeCommitScopes(import.meta.dirname),
        ],
        // ADR-0002: description <= 50, required body wrapped at 72
        'subject-max-length': [RuleConfigSeverity.Error, 'always', 50],
        'body-empty': [RuleConfigSeverity.Error, 'never'],
        'body-leading-blank': [RuleConfigSeverity.Error, 'always'],
        'body-max-line-length': [RuleConfigSeverity.Error, 'always', 72],
        'footer-leading-blank': [RuleConfigSeverity.Error, 'always'],
        // trailers may hold long URLs
        'footer-max-line-length': [RuleConfigSeverity.Disabled],
      },
    } satisfies UserConfig;
    ```
    No preset rule ties `!` to a footer, so `breaking-change-footer`
    is an inline plugin rule: a header with `!` is valid only if the
    footer holds a `BREAKING CHANGE:` line. A footer without `!` stays
    legal.

    commitlint loads a `.ts` config itself, through jiti, which also
    provides `import.meta.dirname`. The import is relative because
    that loader doesn't resolve tsconfig paths. `header-max-length`
    stays at the preset's 100: `type(scope): ` plus a 50-character
    description fits, even with the longest feature scopes.
  - `commitlint.renovate.config.ts`, the relaxed config for Renovate
    PRs only (C56). Renovate builds its titles from dependency names,
    so it can't promise 50 characters. Its commits have no body, and
    its PR bodies are markdown tables that can't be wrapped or end in a
    footer. Type and scope rules still apply:
    ```ts
    import { RuleConfigSeverity, type UserConfig } from '@commitlint/types';
    import base from './commitlint.config';

    export default {
      ...base,
      rules: {
        ...base.rules,
        'subject-max-length': [RuleConfigSeverity.Disabled],
        'body-empty': [RuleConfigSeverity.Disabled],
        'body-max-line-length': [RuleConfigSeverity.Disabled],
        'breaking-change-footer': [RuleConfigSeverity.Disabled],
      },
    } satisfies UserConfig;
    ```
- **Verify:**
  ```bash
  long=$(printf 'a%.0s' {1..51}); wide=$(printf 'a%.0s' {1..73})
  lint() { printf "$@" | pnpm exec commitlint; }
  lint 'feat(repo): add x\n\nExplain why.\n'  # passes
  lint 'bad message\n'                         # fails
  lint 'feat: add x\n\nWhy.\n'                 # fails (scope-empty)
  lint 'feat(nope): add x\n\nWhy.\n'           # fails (scope-enum)
  lint 'feat(repo): add x\n'                   # fails (body-empty)
  lint 'feat(repo): add x\nWhy.\n'             # fails (body-leading-blank)
  lint 'feat(repo): %s\n\nWhy.\n' "$long"      # fails (subject-max-length)
  lint 'feat(repo): add x\n\n%s\n' "$wide"     # fails (body-max-line-length)
  lint 'feat(repo)!: drop x\n\nWhy.\n'         # fails (breaking-change-footer)
  lint 'feat(repo)!: drop x\n\nWhy.\n\nBREAKING CHANGE: y.\n'  # passes
  ```
  The Renovate config accepts a title that the strict one rejects:
  ```bash
  title='chore(deps): update dependency @typescript-eslint/parser to v8.73.0'
  printf '%s\n' "$title" | pnpm exec commitlint # fails: no body, too long
  printf '%s\n' "$title" \
    | pnpm exec commitlint --config commitlint.renovate.config.ts # passes
  ```
  Lint every existing commit too. Each one from C01 on must pass,
  which proves the convention was followed before the tooling existed:
  ```bash
  for c in $(git rev-list HEAD); do
    git log -1 --format=%B "$c" | pnpm exec commitlint >/dev/null \
      || echo "FAIL $c"
  done
  ```
- **Commit:**

  ```text
  build(repo): add commitlint with computed scopes

  Enforce the commit message convention: a scope from the computed enum, a
  description of at most 50 characters, a required body wrapped at 72
  columns, blank lines before body and footers, and a BREAKING CHANGE
  footer whenever the header has a !.

  Refs: ADR-0002
  ```

### C52 — Husky and lint-staged

- **Do:**
  - Install and initialise:
    ```bash
    pnpm add -D husky lint-staged
    pnpm exec husky init
    ```
    `husky init` adds `"prepare": "husky"` to `package.json` and
    writes a `.husky/pre-commit` that runs `pnpm test`.
  - `.husky/commit-msg`:
    ```bash
    pnpm exec commitlint --edit "$1"
    ```
  - `.husky/pre-commit` (replace the default `pnpm test`):
    ```bash
    pnpm exec lint-staged
    ```
  - `lint-staged.config.mjs`:
    ```js
    export default {
      '*.{ts,mjs,html}': ['eslint --fix', 'prettier --write --ignore-unknown'],
      '*.{json,md,yaml,yml,scss,css}': 'prettier --write --ignore-unknown',
    };
    ```
- **Verify:**
  ```bash
  git ls-files --eol .husky/ # expect i/lf w/lf for both hooks
  git commit --allow-empty -m "bad message" # rejected
  git commit --allow-empty -m "docs(repo): add x" # rejected, no body
  git commit --allow-empty # opens .gitmessage; write a message that
                            # follows the rules, it's accepted
  git reset --soft HEAD~1 # undo that test commit
  ```
  - Stage a badly formatted `.md`; the commit reformats it.
- **Commit:**

  ```text
  build(repo): add husky hooks and lint-staged

  commit-msg runs commitlint; pre-commit formats and lints the staged
  files.

  The hook scripts are LF-only, so they run under Git Bash on Windows.
  ```

### C53 — gitleaks in pre-commit

- **Do:** add to `.husky/pre-commit`, before `lint-staged`:
  ```sh
  if ! command -v gitleaks >/dev/null 2>&1; then
    echo "gitleaks not found. Install: winget install Gitleaks.Gitleaks" >&2
    exit 1
  fi
  gitleaks git --pre-commit --staged --redact --verbose
  ```
  This needs gitleaks 8.19 or newer, where the `git` subcommand
  replaced `protect`. The README already lists gitleaks as a
  prerequisite (C02).
- **Verify:**
  - Stage a file with a fake token and commit it. Don't use AWS's
    documented sample keys: gitleaks ignores values containing
    "example". Build the token from two parts, so that this plan
    doesn't contain a secret that a scanner would flag:
    ```bash
    a=ghp_; b=R7kLm2Qx9ZtP4vBn8WcJ5sHd3FgYe6UaNo1X
    echo "token = \"$a$b\"" > leak.txt
    git add leak.txt
    git commit -m "chore(repo): add leak" -m "Test only." # blocked
    ```
    gitleaks reports a `github-pat` finding.
  - Unstage the file and delete it:
    ```bash
    git restore --staged leak.txt && rm leak.txt
    ```
- **Commit:**

  ```text
  build(repo): scan staged changes with gitleaks

  Block commits that contain secrets before they reach the public
  repository. The hook fails with an install hint when gitleaks is
  missing.
  ```

### C54 — ADR-0016

- **Do:** write `0016-commit-tooling-and-hooks.md`. It covers the
  **tooling only**. The message format itself is ADR-0002, which this
  ADR cites and does not repeat. Contents:
  - the computed scope enum, and why free-form scopes were rejected;
  - the commitlint rules that implement ADR-0002, including the inline
    `breaking-change-footer` rule that ties `!` to a footer; the `.ts`
    config loaded through jiti with a relative import of the scope
    helper; and the relaxed Renovate config with its reason;
  - Husky + lint-staged vs Lefthook, and LF enforcement;
  - gitleaks in pre-commit: the `git` subcommand (8.19 or newer) and
    the install hint when it's missing;
  - the `.gitmessage` template;
  - "CI re-validates, because `--no-verify` exists".
- **Commit:**

  ```text
  docs(adr): add ADR-0016 on commit tooling

  Record commitlint with the computed scope enum, Husky with lint-staged,
  and gitleaks in pre-commit.

  CI validates everything again, because hooks can be skipped with
  --no-verify.

  Refs: ADR-0002
  ```

**Exit check:**

- `bad message` is rejected, and so is a valid header without a body.
- `feat(core-ui): add x` with a body is accepted. It uses a real
  scope, because the sandbox feature was deleted in X4.
- An unformatted staged file gets formatted.
- The fake secret is blocked.

---

## Phase 7 — CI and GitHub settings (first PRs)

> **How the release workflow pushes to protected `main`.** `nx release`
> commits the `CHANGELOG.md` and the version bump, tags, and pushes, and
> a protected `main` would reject that push. The ruleset for `main`
> (P7b) therefore lists the GitHub Actions app as a bypass actor. No
> other workflow has `contents: write`, so only `release.yml` can
> actually push.

### Branch `ci/add-workflows`

PR title: `ci(ci): add continuous integration and release workflows`

#### C55 — Composite setup action

- **Do:** `.github/actions/setup/action.yml`
  ```yaml
  name: setup
  description: Install pnpm, node, dependencies; set Nx SHAs; restore Nx cache
  runs:
    using: composite
    steps:
      - uses: pnpm/action-setup@v6 # reads packageManager
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: pnpm }
      - run: pnpm install --frozen-lockfile
        shell: bash
        env:
          HUSKY: 0
      - uses: nrwl/nx-set-shas@v5
      - uses: actions/cache@v6
        with:
          path: .nx/cache
          key: nx-${{ runner.os }}-${{ github.sha }}
          restore-keys: nx-${{ runner.os }}-
  ```
  A job that uses this action runs `actions/checkout@v7` with
  `fetch-depth: 0` **before** it, because a local action is read from
  the checked-out workspace.

  `HUSKY: 0` keeps Husky from installing the Git hooks in CI. Without
  it, the release commit that `nx release` makes (C58) would run
  `pre-commit`, which stops because CI has no gitleaks. CI
  re-validates everything itself.

  CI installs from npmjs.org, the default, so nothing is configured.
  If CI ever needs a different registry, set `pnpm_config_registry` in
  the `env` of the install step. It overrides `.npmrc`, and pnpm 11
  and later read `pnpm_config_*` variables, not `npm_config_*`. Keep
  the token in a repository secret. `--frozen-lockfile` makes the
  install fail rather than rewrite `pnpm-lock.yaml`, so CI never
  changes the lockfile.

  Version tags are fine for now; Renovate's `config:best-practices`
  pins them to digests later. Every action is on its current major,
  and all of them run on Node 24.
- **Commit:**

  ```text
  ci(ci): add composite setup action

  Share the pnpm and Node setup, the dependency install, the Nx base and
  head SHAs and the Nx cache restore between all jobs.

  Husky is off during the install, so CI never installs the Git hooks.
  ```

#### C56 — `ci.yml`

- **Do:** `.github/workflows/ci.yml`
  - `on`: `pull_request` and `push` to `main`. The pull request types
    are `opened`, `edited`, `synchronize` and `reopened`; `edited`
    re-runs the workflow when the title or description changes.
  - `permissions: { contents: read, actions: read }`. The `actions`
    scope is for `nx-set-shas`, which looks up the last successful
    run when the event is a push.
  - `concurrency`: group `ci-${{ github.ref }}` with
    `cancel-in-progress: true`
  - Jobs. The **job ids are the required-check names**, so never
    rename them casually. Every job starts with `actions/checkout@v7`
    and `fetch-depth: 0`, and every job except `gitleaks` then runs
    `./.github/actions/setup`:

    | Job id | Runs on | Steps after that |
    |---|---|---|
    | `quality` | ubuntu-latest | `pnpm nx format:check`, then `pnpm nx affected -t lint typecheck test build --parallel=3` |
    | `e2e` | ubuntu-latest | `pnpm exec playwright install --with-deps chromium`, then `pnpm nx affected -t e2e`; on `failure()` upload `playwright-report/` and `test-results/` (both at the repo root) with `actions/upload-artifact@v7` |
    | `commitlint` | ubuntu-latest, `if: github.event_name == 'pull_request'` | see below |
    | `windows-smoke` | windows-latest, `defaults.run.shell: bash` | `pnpm nx run-many -t build test -p api web api-db-schema` |
    | `gitleaks` | ubuntu-latest | see below |

  - The `commitlint` job lints what will land on `main`: the PR title
    and body, and every commit on the branch. With
    `squash_merge_commit_message=PR_BODY` (P7b), the squash commit is
    the title, a blank line and the description, so that combination
    is what gets linted.
    - Title and body go through `env` and are never interpolated into
      the script, which prevents injection.
    - A body typed in the web UI has CRLF line endings, so `tr`
      strips the `\r`.
    - Renovate PRs use the relaxed config from C51. The job picks it
      from the PR author.
    ```yaml
    commitlint:
      if: github.event_name == 'pull_request'
      runs-on: ubuntu-latest
      env:
        CONFIG: >-
          ${{ github.event.pull_request.user.login == 'renovate[bot]'
          && 'commitlint.renovate.config.ts' || 'commitlint.config.ts' }}
      steps:
        # checkout and setup first, like every job
        - name: PR title and body (the future squash commit)
          env:
            PR_TITLE: ${{ github.event.pull_request.title }}
            PR_BODY: ${{ github.event.pull_request.body }}
          run: |
            printf '%s\n\n%s\n' "$PR_TITLE" "$PR_BODY" | tr -d '\r' \
              | pnpm exec commitlint --config "$CONFIG" --verbose
        - name: PR commits
          env:
            BASE: ${{ github.event.pull_request.base.sha }}
            HEAD: ${{ github.event.pull_request.head.sha }}
          run: |
            pnpm exec commitlint --config "$CONFIG" \
              --from "$BASE" --to "$HEAD" --verbose
    ```
    Because `edited` is in the trigger types, the job re-runs when you
    fix the title or the description.
  - The `gitleaks` job needs no setup, because the action downloads
    its own gitleaks. It reads the PR's commit list through the API,
    hence `pull-requests: read`. Its PR comments would need `write`,
    so they're switched off, and a leak fails the check instead.
    `GITLEAKS_LICENSE` is only needed for organization accounts.
    ```yaml
    gitleaks:
      runs-on: ubuntu-latest
      permissions: { contents: read, pull-requests: read }
      steps:
        - uses: actions/checkout@v7
          with: { fetch-depth: 0 }
        - uses: gitleaks/gitleaks-action@v3
          env:
            GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
            GITLEAKS_ENABLE_COMMENTS: false
    ```
  - `.github/pull_request_template.md`. GitHub prefills every new PR
    description with it. It's plain text with no HTML comments,
    because comments would end up in the squash commit:
    ```markdown
    What changed and why, wrapped at 72 columns. Replace this paragraph.

    Refs: ADR-NNNN
    ```
    Delete the `Refs` line if no ADR applies. Markdown is fine as long
    as lines stay within 72 columns.
  - The `openspec` job isn't part of this workflow yet. It's added in
    phase 9 (C67), because OpenSpec isn't installed until then and
    the job would fail.
- **Commit:**

  ```text
  ci(ci): add ci workflow with required checks

  Run quality, e2e, commitlint, windows-smoke and gitleaks on every pull
  request and on pushes to main.

  commitlint checks the PR title and body, which become the squash commit
  on main, and every commit on the branch. A PR template gives the body
  its shape.

  Refs: ADR-0002
  ```

#### C57 — `nx release` configuration

- **Do:** this commit is a spike. The goal: one `v{version}` tag for
  the whole workspace, a root `CHANGELOG.md`, a GitHub Release, and
  nothing published to npm.
  - Starting config in `nx.json`:
    ```jsonc
    "release": {
      "projects": ["api", "web"],
      "projectsRelationship": "fixed",
      "releaseTag": { "pattern": "v{version}" },
      "version": {
        "conventionalCommits": true,
        "fallbackCurrentVersionResolver": "disk"
      },
      "conventionalCommits": { "useCommitScope": false },
      "changelog": {
        "automaticFromRef": true,
        "workspaceChangelog": {
          "file": "CHANGELOG.md",
          "createRelease": "github"
        },
        "projectChangelogs": false
      },
      "git": {
        "commitMessage": "chore(release): v{version}",
        "commitArgs": [
          "-m",
          "Bump the workspace version and update CHANGELOG.md."
        ]
      }
    }
    ```
  - `useCommitScope: false` is needed here. By default Nx counts a
    commit towards the version only when its scope names a released
    project (`api` or `web`) or is empty, and counts every other
    commit as a patch at most, even a breaking one. Most scopes in
    this repo are library names such as `core-ui`, so with the default
    a `feat` would only ever bump the patch version.
  - While the version is 0.x, Nx also shifts derived bumps down by
    default: a `feat` bumps the patch and a breaking change the minor.
    Pass an explicit specifier such as `0.1.0` to choose the version
    yourself.
  - `fallbackCurrentVersionResolver: "disk"` and `automaticFromRef`
    make the first release work without `--first-release`, so
    `release.yml` needs no extra flag. With no git tag yet, Nx takes
    the starting version from the manifests below and builds the
    changelog from the first commit. Once a tag exists, neither
    setting is used.
  - `apps/api` and `apps/web` each get a `package.json` beside their
    `project.json`, with the project's name, `"version": "0.0.0"` and
    `"private": true`. Nx writes each new version into it, and the
    first release reads its starting version from it, because there
    is no git tag yet and CI can't prompt.
  - The release commit follows ADR-0002 too, so it gets a body: the
    second `-m` becomes the body paragraph. `commitArgs` is an array
    because Nx splits a string on spaces, which would break the quoted
    message.
    - After the first release, lint the result with:
      ```bash
      git log -1 --format=%B | pnpm exec commitlint
      ```
- **Verify:**
  ```bash
  pnpm nx release --dry-run --skip-publish
  ```
  Shows the version, the changelog and the tag, and writes nothing.
  With no tag yet, it reports that it falls back to the version in
  the manifests.
- **Commit:**

  ```text
  build(release): configure nx release

  Release the whole workspace under one version, with a root CHANGELOG.md
  and a GitHub release. Nothing is published to npm.

  The api and web apps get private manifests that hold the version.
  ```

#### C58 — `release.yml`

- **Do:** `.github/workflows/release.yml`
  ```yaml
  name: release
  on:
    workflow_dispatch:
      inputs:
        specifier:
          description: Version or bump; empty derives it from the commits
          required: false
  permissions:
    contents: write
    actions: read
  jobs:
    release:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v7
          with: { fetch-depth: 0 }
        - uses: ./.github/actions/setup
        - run: |
            git config user.name "github-actions[bot]"
            git config user.email \
              "41898282+github-actions[bot]@users.noreply.github.com"
        - run: pnpm nx release $SPECIFIER --skip-publish
          env:
            GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
            SPECIFIER: ${{ inputs.specifier }}
  ```
  The input goes through `env` and is not interpolated into the
  script, like the PR title and body in C56. `--yes` is left out: Nx
  rejects it together with `--skip-publish`, which already answers the
  publish prompt. The first run needs no `--first-release`, because the
  fallbacks from C57 cover the missing tag.

  Nx commits, tags and pushes by itself, because it has to push to
  create the GitHub release. The ruleset's bypass for the GitHub
  Actions app (P7b) lets the push through, and `HUSKY: 0` from the
  setup action keeps the hooks out of the release commit.
- **Commit:**

  ```text
  ci(release): add manual release workflow

  Run nx release from workflow_dispatch. The version is derived from the
  conventional commits unless a specifier is given.
  ```

#### P7a — Open, watch and merge the first PR

Create the branch **before** C55 with
`git switch -c ci/add-workflows`, and commit C55–C58 on it. Then:

```bash
git push -u origin ci/add-workflows
# the PR body lives outside the repo, so it's never committed
cat > ../pr-body.md <<'EOF'
Add the composite setup action, the CI workflow with the five required
checks, the nx release configuration and the manual release workflow.

This is phase 7 of docs/bootstrap-plan.md. From here on, main only
changes through pull requests.
EOF
gh pr create \
  --title "ci(ci): add continuous integration and release workflows" \
  --body-file ../pr-body.md
```

Watch the checks. Right after the PR is created, `gh` may say that no
checks have been reported yet; run it again after a few seconds:

```bash
gh pr checks --watch
```

Every job must be green before you merge. Fix on the branch. P7b's
merge settings aren't applied yet, so this merge passes the title and
the body itself:

```bash
gh pr merge --squash --delete-branch \
  --subject "$(gh pr view --json title -q .title)" \
  --body-file ../pr-body.md
```

From the next PR on, GitHub builds the squash commit from the title
and the body, and `gh pr merge --squash --delete-branch` is enough.

#### P7b — Repository settings (commands, no commit)

```bash
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)

# Squash only; the PR title and body become the commit; delete branches
gh api -X PATCH "repos/$REPO" \
  -F allow_squash_merge=true -F allow_merge_commit=false \
  -F allow_rebase_merge=false -F delete_branch_on_merge=true \
  -F allow_auto_merge=true \
  -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=PR_BODY

# Secret scanning and push protection on
gh api -X PATCH "repos/$REPO" --input - <<'JSON'
{ "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" } } }
JSON

# Dependabot alerts on, Dependabot PRs off (Renovate opens the PRs)
gh api -X PUT "repos/$REPO/vulnerability-alerts"
gh api -X DELETE "repos/$REPO/automated-security-fixes"

# Ruleset for main
gh api -X POST "repos/$REPO/rulesets" --input - <<'JSON'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": {
    "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] }
  },
  "bypass_actors": [
    { "actor_id": 15368, "actor_type": "Integration",
      "bypass_mode": "always" }
  ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["squash"] } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          { "context": "quality" }, { "context": "e2e" },
          { "context": "commitlint" }, { "context": "windows-smoke" },
          { "context": "gitleaks" } ] } }
  ]
}
JSON
```
- `15368` is the id of the GitHub Actions app. Check it with:
  ```bash
  gh api apps/github-actions -q .id
  ```
  Leave out the leading slash: Git Bash would rewrite `/apps/...` as a
  Windows path.
- The approval count is `0` because you're the only maintainer and
  can't approve your own PR.
- Create the ruleset after P7a, so you've seen the five check names
  report: a required name that never reports leaves every PR waiting
  for it.

#### P7c — Exit drill

1. On a branch, open a PR titled `update stuff` with a trivial change
   and a commit message that follows the rules: `commitlint` fails
   and merging is blocked.
2. Rename the PR to `docs(repo): clarify readme` and clear the
   description that GitHub prefilled from the template: `commitlint`
   still fails (`body-empty`).
3. Write a description that follows the rules: it turns green.
4. Close it without merging, or merge it if the change is worth
   keeping.
5. Also try pushing to `main` directly:
   ```bash
   git switch main
   git pull --ff-only
   git commit --allow-empty -m "docs(repo): test direct push" \
     -m "Must be rejected."
   git push origin main
   ```
   It must be rejected with `GH013: Repository rule violations found`.
   Then drop the test commit:
   ```bash
   git reset --hard origin/main
   ```

### Branch `docs/adr-0017-0019`

PR title: `docs(adr): add ADR-0017 to ADR-0019 on git and ci`

#### C59 — ADR-0017 to ADR-0019

Create the branch from an up-to-date `main` first, with
`git switch -c docs/adr-0017-0019`.

- **Do:**
  - **0017: trunk-based development.** Ruleset vs classic protection,
    and why; squash commits built from the PR title + PR body
    (ADR-0002); 0 approvals for a solo maintainer; branch naming:
    `<type>/<kebab-description>`, where the type is the PR title's
    type (`ci/add-workflows`, `feat/<change-id>`), and
    `spike/<name>` for throwaways.
  - **0018: CI.** The job table; required checks; the commitlint job,
    including the Renovate exception; token permissions
    (`actions: read` for `nx-set-shas`); Husky off in CI; Windows
    smoke scope; why `openspec` comes later.
  - **0019: releases.** The final `nx release` config from the C57
    spike, including why `useCommitScope` is off, the first-release
    fallbacks and why the apps carry manifests; workflow_dispatch;
    the push through the Actions bypass actor, and why only
    `release.yml` has `contents: write`.
- **Commit:**

  ```text
  docs(adr): add ADR-0017 to ADR-0019 on git and ci

  Record trunk-based development protected by a ruleset, CI on GitHub
  Actions, and releases with nx release.
  ```
- Push and open the PR with `--body-file`; the body is the C59 commit
  body. Merge after the checks pass.

**Exit check:** P7c passes; this PR merged through the full check set;
there's a `main` push run of `ci.yml` and it's green.

---

## Phase 8 — Dependencies and security

> **How Nx updates are applied.** Renovate can bump `nx` and `@nx/**`,
> but the workspace then needs `nx migrate`, and Renovate runs commands
> only through `postUpgradeTasks`, which the Mend-hosted app doesn't
> allow on its free plan. The `nx` group is therefore labelled
> `needs-nx-migrate` and never automerges, and you apply its migrations
> yourself on the Renovate branch (C60).

> **No onboarding PR.** `renovate.json` is on `main` before you install
> the app, so Renovate skips its onboarding PR. It opens a Dependency
> Dashboard issue and its first pin and update PRs instead.

### Branch `chore/deps-security`

PR title: `chore(deps): add renovate, codeql and nightly workflows`

Create the branch from an up-to-date `main` first, with
`git switch -c chore/deps-security`, and commit C60–C63 on it. P8 opens
the PR.

#### C60 — `renovate.json`

- **Do:**
  ```json
  {
    "$schema": "https://docs.renovatebot.com/renovate-schema.json",
    "extends": [
      "config:best-practices",
      ":semanticCommits",
      ":semanticCommitScope(deps)",
      ":dependencyDashboard"
    ],
    "packageRules": [
      {
        "matchDepTypes": ["devDependencies"],
        "matchUpdateTypes": ["patch"],
        "automerge": true
      },
      {
        "groupName": "nx",
        "matchPackageNames": ["nx", "@nx/**"],
        "addLabels": ["needs-nx-migrate"],
        "automerge": false
      },
      {
        "groupName": "angular",
        "matchPackageNames": [
          "@angular/**",
          "@angular-devkit/**",
          "@schematics/angular",
          "angular-eslint",
          "@angular-eslint/**"
        ]
      },
      {
        "groupName": "nestjs",
        "matchPackageNames": ["@nestjs/**"]
      },
      {
        "groupName": "node and native modules",
        "matchPackageNames": ["node", "better-sqlite3", "@types/node"]
      },
      {
        "description": "pnpm 12 cannot run on the company registry yet.",
        "matchPackageNames": ["pnpm"],
        "matchDepTypes": ["packageManager"],
        "allowedVersions": "<12.0.0"
      }
    ]
  }
  ```
  What the config relies on:

  - `config:best-practices` pins `devDependencies` and GitHub Actions (to
    digests), so the first PRs are pin PRs. It also waits three days
    after a release before proposing an npm update, and runs lock file
    maintenance weekly.
  - Production `dependencies` get the commit type `fix` and everything
    else `chore`, so titles read `fix(deps): …` or `chore(deps): …`. A
    `fix(deps)` commit counts as a patch for `nx release` (C57).
  - The relaxed commitlint config from C51 accepts Renovate's long
    titles, its commits without a body and its markdown PR bodies. C56
    picks it whenever the PR author is `renovate[bot]`.
  - Patch updates of `devDependencies` automerge once the required
    checks pass: Renovate asks GitHub to merge the PR, which the
    `allow_auto_merge` setting from P7b permits. The `nx` rule comes
    after that rule and sets `automerge: false`, because later rules
    override earlier ones and an Nx update of any size can come with
    migrations.
  - The Node and better-sqlite3 group is the mitigation for a new Node
    version that better-sqlite3 has no prebuilt binary for yet. The
    Windows smoke job in `ci.yml` catches it if one slips through.
  - The pnpm rule keeps the `packageManager` pin below pnpm 12. pnpm 12
    can't start on a registry that answers 406 to npm's abbreviated
    metadata format (phase 0, step 2). Such an update PR would pass CI,
    which installs from npmjs.org, and then break installs on that
    machine. Remove the rule once the registry accepts the request.
    Renovate reads the field as a dependency named `pnpm` of type
    `packageManager` (checked in Renovate 44.257.9). Don't add
    `matchUpdateTypes` to this rule: `allowedVersions` can't share a
    rule with it. **verify:** after the first Renovate run, the
    Dependency Dashboard lists no pnpm 12 update.

  An Nx update PR needs `nx migrate`, which Renovate can't run (see the
  note at the top of this phase). On a PR labelled `needs-nx-migrate`,
  run this in your clone:

  ```bash
  gh pr checkout <number>
  pnpm nx migrate nx@<version> --include=required
  pnpm nx migrate --run-migrations --if-exists
  ```

  - `<version>` is the new Nx version, listed in the PR description.
  - Run the first `nx migrate` before any `pnpm install` on this branch.
    It reads the installed Nx version from `node_modules`, so after an
    install it finds no migrations. If you did install, add
    `--from nx@<previous version>`.
  - `--include=required` limits the update to Nx and its plugins, which
    is all the PR contains. `--run-migrations` installs the packages
    first. `--if-exists` lets it succeed when the first command wrote no
    `migrations.json`, because the update had no migrations.
  - Delete `migrations.json` once the migrations have run
    (`rm -f migrations.json`), so that it isn't committed.
  - Run `GREEN`, commit what the migrations changed with a message that
    follows ADR-0002 (for example, the header
    `chore(deps): apply nx migrations`), and push it to the Renovate
    branch.
  - Renovate then stops rebasing the branch and says so in an
    "Edited/Blocked" comment. If `main` moves on before you merge,
    update the branch with `gh pr update-branch`. Merge with
    `gh pr merge --squash --delete-branch`.
- **Commit:**

  ```text
  chore(deps): add renovate configuration

  Renovate opens grouped update PRs for Nx, Angular, NestJS and Node with
  its native modules, automerges devDependency patches and writes
  conventional commit titles. Nx updates get a label, because their
  migrations are run by hand.

  pnpm updates are held below 12, which cannot start on the company
  registry.

  Refs: ADR-0002
  ```

#### C61 — CodeQL

- **Do:** `.github/workflows/codeql.yml`
  ```yaml
  name: codeql
  on:
    pull_request:
    push:
      branches: [main]
    schedule:
      - cron: '17 4 * * 1'
  permissions:
    contents: read
    security-events: write
  jobs:
    analyze:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v7
        - uses: github/codeql-action/init@v4
          with:
            languages: javascript-typescript
            build-mode: none
        - uses: github/codeql-action/analyze@v4
  ```
  - `build-mode: none` analyzes the source without building it, so the
    job needs neither the setup action nor an install.
  - The schedule is Mondays at 04:17 UTC. GitHub delays scheduled runs
    at the start of the hour, so the minute isn't 0.
  - The CodeQL action's `v4` runs on Node 24; its `v3` runs on Node 20.
  - Not a required check: only the `ci.yml` jobs are required.
- **Commit:**

  ```text
  ci(ci): add codeql analysis workflow

  Scan JavaScript and TypeScript with CodeQL on pull requests, on main and
  weekly. It is free for public repositories.
  ```

#### C62 — Nightly

- **Do:** `.github/workflows/nightly.yml`
  - `on`: `schedule` with `cron: '23 2 * * *'` (02:23 UTC), and
    `workflow_dispatch`
  - `permissions: { contents: read, actions: read }`. The `actions`
    scope is for `nx-set-shas` in the setup action, which looks up the
    last successful run on a `schedule` run as it does on a push (C56).
  - Jobs. Every job starts with `actions/checkout@v7` and
    `fetch-depth: 0`, then runs `./.github/actions/setup`:

    | Job id | Runs on | Steps after that |
    |---|---|---|
    | `e2e-all-browsers` | ubuntu-latest | `pnpm exec playwright install --with-deps`, then `pnpm nx run web-e2e:e2e --skipNxCache` with `E2E_ALL_BROWSERS: 1` in `env`; on `failure()` upload `playwright-report/` and `test-results/` as the artifact `playwright-report` with `actions/upload-artifact@v7` |
    | `mutation` | ubuntu-latest | `pnpm run mutate`; on `always()` upload `reports/mutation/` as the artifact `mutation-report` with `actions/upload-artifact@v7` |
    | `audit` | ubuntu-latest | `pnpm audit --audit-level=high` |

  - `--skipNxCache` makes Nx run Playwright even when the code is the
    same as in a cached run. The nightly exists to catch changes around
    the code (the runner image, system libraries) and flaky tests, which
    a replayed result would hide.
  - The two uploads need different artifact names, because artifacts in
    one run must be unique and the default name is `artifact`.
  - The minute isn't 0 for the reason given in C61. GitHub also disables
    scheduled workflows of a public repository after 60 days without
    repository activity; enable the workflow again in the Actions tab.
- **Commit:**

  ```text
  ci(ci): add nightly workflow

  Run e2e on all three browsers, Stryker mutation testing and pnpm audit
  every night and on demand.
  ```

#### C63 — ADR-0020

- **Do:** write `0020-dependency-and-security-tooling.md`. It covers:

  - Renovate vs Dependabot, and the hosted app vs self-hosting;
  - why Nx migrations run by hand on `needs-nx-migrate` PRs;
  - the groups, the automerge policy and the `fix`/`chore` commit types;
  - CodeQL, the nightly `pnpm audit`, and gitleaks in hooks and CI;
  - GitHub secret scanning and push protection (P7b).
- **Commit:**

  ```text
  docs(adr): add ADR-0020 on dependency security

  Record Renovate, CodeQL, pnpm audit and gitleaks, and why Nx migrations
  run by hand on labelled Renovate PRs.
  ```

#### P8 — Open, merge and install

Push the branch and open the PR. Its body lives outside the repo, so
it's never committed:

```bash
git push -u origin chore/deps-security
cat > ../pr-body.md <<'EOF'
Add the Renovate configuration, a CodeQL workflow and a nightly workflow
that runs e2e on all browsers, mutation testing and pnpm audit.
EOF
gh pr create \
  --title "chore(deps): add renovate, codeql and nightly workflows" \
  --body-file ../pr-body.md
```

Watch the checks, then merge. If `gh` says that no checks have been
reported yet, run it again after a few seconds. P7b's merge settings are
applied now, so the squash commit takes its title and body from the PR:

```bash
gh pr checks --watch
gh pr merge --squash --delete-branch
```

Then install the Renovate GitHub App (https://github.com/apps/renovate):
choose Install and select only this repository.

Run the nightly workflow by hand. `gh run watch` lists the runs in
progress; pick the nightly one:

```bash
gh workflow run nightly.yml
gh run watch
```

**Exit check:**

- A Dependency Dashboard issue appears, and Renovate opens its first PRs
  (the pin PRs, at least). Every title is `chore(deps): …`, or
  `fix(deps): …` for a production dependency, and `commitlint` passes on
  each.
- CodeQL passes on the PR and on the push to `main`.
- The manual nightly run is green.

---

## Phase 9 — OpenSpec and AI tooling

### Branch `chore/openspec`

PR title: `chore(openspec): adopt openspec and ai tooling`

Create the branch from an up-to-date `main` first, with
`git switch -c chore/openspec`, and commit C64–C70 on it. P9 opens the
PR.

#### C64 — Add OpenSpec

- **Do:**
  - Switch off OpenSpec's telemetry and registry check first. It sends
    anonymous usage events, and `openspec update` asks the npm registry
    (registry.npmjs.org, unless `npm_config_registry` is set) whether a
    newer CLI exists. One variable stops both. Open a new terminal
    afterwards:
    ```bash
    setx OPENSPEC_TELEMETRY 0
    ```
    CI needs nothing, because OpenSpec skips both when `CI` is set.
  - Install it and check the version:
    ```bash
    pnpm add -D @fission-ai/openspec
    pnpm exec openspec --version
    ```
- **Commit:**

  ```text
  build(openspec): add openspec as a dev dependency

  Pin the OpenSpec CLI in the workspace, so every contributor and CI use
  the same version through pnpm exec.
  ```

#### C65 — `openspec init`

- **Do:**
  - Run (**verify:** the flags with `--help` first):
    ```bash
    pnpm exec openspec init --tools claude --scope project --profile core
    ```
    - `--scope project` keeps the skills in the repository. Without it,
      OpenSpec 2.x installs them in your home folder for every project
      on the machine, and the repo gets none.
    - `--profile core` ignores a changed machine default. The core
      profile has six skills: `openspec-propose`, `openspec-explore`,
      `openspec-apply-change`, `openspec-update-change`,
      `openspec-sync-specs` and `openspec-archive-change`.
    - `init` and `update` fetch the skills from OpenSpec's GitHub
      release tag, so they need Git and network access to github.com.
  - Then inspect carefully:
    ```bash
    git status
    ```
    - `openspec/`: `config.yaml`, which `init` creates and C66 takes
      over, and a `.gitkeep` in `specs/` and in `changes/archive/`.
    - `.agents/skills/`: the six skills, plus a marker file,
      `.openspec-target`. This is the one real copy.
    - `.claude/skills/`: the same six skills, which is where Claude
      Code reads them. On Windows they are plain copies; elsewhere
      OpenSpec makes symlinks.
    - Nothing else. OpenSpec 2.x writes no marker blocks into
      `CLAUDE.md` or `AGENTS.md`, so both stay as they are. If either
      changed, stop and find out why.
  - The generated paths are `.agents/skills/openspec-*/`,
    `.agents/skills/.openspec-target` and `.claude/skills/openspec-*/`.
    They go into AGENTS.md's "generated, do not edit" section (C68).
  - Add the two skill folders to `.prettierignore`, so Prettier neither
    reformats them nor fails on them:
    ```gitignore
    .agents/skills/openspec-*/
    .claude/skills/openspec-*/
    ```
    ESLint doesn't lint Markdown here, so its config needs no change.
- **Verify:** `GREEN`;
  ```bash
  pnpm exec openspec list
  ```
  Runs and prints "No active changes found."
- **Commit:**

  ```text
  chore(openspec): initialize openspec for claude

  Commit the OpenSpec folders and the skills OpenSpec generates for
  Claude Code in .agents/skills and .claude/skills. The skills are never
  edited by hand and are regenerated with openspec update.
  ```

#### C66 — `openspec/config.yaml`

- **Do:**
  - `init` created the file with `schema: spec-driven` and commented
    examples. It is yours from here on: OpenSpec doesn't regenerate it.
  - **verify:** the keys at the installed version. 2.1.0 reads
    `schema`, `skillsScope`, `context` (50 KB at most), `rules` and
    `operations`. A `rules` entry is a list of strings per artifact id,
    and the ids of the `spec-driven` schema are `proposal`, `specs`,
    `design` and `tasks`.
  - Write the file:
    ```yaml
    schema: spec-driven
    skillsScope: project
    context: |
      - One library per feature and side at libs/<side>/<scope>/<feature>;
        its layers are folders src/<layer>/; side ∈ {web, api, common};
        layer ∈ {domain, application, infrastructure, presentation}.
        (ADR-0006)
      - api has no presentation layer; controllers are api infrastructure.
        (ADR-0006)
      - A feature never imports another feature; cross-feature screens are
        composed in apps/web pages. (ADR-0006, ADR-0007)
      - Pages in apps/web/src/app/pages only bind inputs/outputs and
        navigate; no services, HTTP or computed business values. (ADR-0006)
      - Presentation may import only RouterLink from @angular/router.
        (ADR-0007)
      - Domain imports no framework, ORM, zod, node:* or rxjs. (ADR-0007)
      - The API contract is Zod in
        libs/common/<scope>/<feature>/src/infrastructure. (ADR-0011)
      - All Drizzle tables live in libs/api/db/schema/src/infrastructure;
        migrations are generated SQL in apps/api/migrations. (ADR-0012)
      - New libraries and layers are created only via
        `nx g @cbv/archkit:feature|layer`. (ADR-0008)
      - Coverage: every layer 100%, apps and the plugin 80%. (ADR-0013)
      - TDD gate: write the test, run it, show the verbatim failing assertion,
        stop; implement only after explicit maintainer approval. (ADR-0015)
      - Commit scopes: <scope>-<feature> or one of the extras. (ADR-0016)
    rules:
      proposal:
        - State the sides affected and whether a contract changes.
      specs:
        - Scenarios use Given/When/Then and describe behaviour, never
          library names.
      design:
        - Apply the ADR escalation rule. A decision that is cross-cutting,
          hard to reverse, or adds or removes a dependency requires a
          task to write ADR-NNNN, and a config.yaml update in the same
          change.
      tasks:
        - Every task names its target as <side>/<scope>/<feature>/<layer>
          (the library plus the layer folder).
        - No task plans a cross-feature import.
        - Every behavioural change is a test task followed by an
          implementation task.
        - New libraries come from the generator.
    ```
    - `skillsScope: project` records that the skills stay in the
      repository. Without it, an interactive `openspec update` offers
      to move them to your home folder.
    - `context` holds checkable constraints only. Each line cites its
      ADR, and rationale stays in the ADR. The lines above are the
      starting set.
    - `context` reaches every artifact, while a `rules` list reaches
      only the artifact it is keyed by.
  - Specs are read on demand via the CLI and are never `@`-imported.
- **Verify:**
  ```bash
  pnpm exec openspec validate --all --strict
  pnpm exec openspec new change config-check
  pnpm exec openspec instructions proposal --change config-check
  ```
  - `validate` prints "No items found to validate." and exits 0 while
    there are no specs and no changes, so the CI job (C67) needs no
    special case. `--strict` makes warnings fail too.
  - `instructions` prints your `context` and the rules for the
    proposal. A `rules` key that matches no artifact is reported as a
    warning, so a typo shows up here.
  - Delete the throwaway change: `rm -r openspec/changes/config-check`.
- **Commit:**

  ```text
  chore(openspec): add config with adr constraints

  Digest the accepted ADRs into checkable constraints with citations, and
  add artifact rules including the TDD gate and the ADR escalation rule.
  The config also records that the OpenSpec skills stay in the repo.

  Rationale stays in the ADRs.
  ```

#### C67 — The `openspec` CI job

- **Do:** add this job to `ci.yml`. Its id is the required-check name,
  like the other jobs (C56):
  ```yaml
  openspec:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: ./.github/actions/setup
      - run: pnpm exec openspec validate --all --strict
  ```
  The job becomes a required check in P9, once it has reported on the
  PR.
- **Commit:**

  ```text
  ci(ci): validate openspec artifacts

  Fail pull requests whose specs or changes do not pass strict OpenSpec
  validation.
  ```

#### C68 — Full AGENTS.md

- **Do:** rewrite `AGENTS.md`. Sections:
  1. **Commands:** `pnpm nx …` for serve, test, lint, typecheck, e2e,
     db-generate and db-migrate; `pnpm run mutate` for mutation
     testing; `pnpm exec <tool>` for any other binary, never a global
     install. OpenSpec is one of those binaries. The skills it
     generates say `openspec …`, but it isn't on the PATH, so run
     `pnpm exec openspec …`, with `OPENSPEC_TELEMETRY=0` set (C64).
  2. **Architecture in one screen:** sides, layers, the effective-rules
     table, pages bind only, core-UI components are dumb (no
     services). Link ADR-0006 to ADR-0012.
  3. **Adding a feature:** the OpenSpec flow, then the generators with
     examples, then the TDD gate.
     - `/openspec-propose` writes the proposal, specs, design and
       tasks. Review them.
     - `/openspec-apply-change` implements the tasks.
     - `/openspec-archive-change` archives the finished change.
  4. **The TDD gate,** verbatim from ADR-0015.
  5. **Commits and PRs (ADR-0002):**
     - types and the scope enum;
     - the header description has at most 50 characters (imperative,
       lower-case, no period);
     - the body is required, explains what and why, and is wrapped at
       72 columns;
     - footers: `Refs: ADR-NNNN` and `BREAKING CHANGE:`;
     - never use `git commit -m` for a single line; run
       `git config commit.template .gitmessage` once per clone;
     - branch names: `<type>/<kebab-description>`;
     - the squash commit is the PR title + PR description, so PRs follow
       the same rules (`gh pr create --body-file`).
  6. **Generated files, do not edit:** the paths from C65, plus
     `apps/api/migrations/**` (edit the schema, then `db-generate`) and
     `CHANGELOG.md`.
  7. **Dependency upgrades:**
     - the `needs-nx-migrate` procedure (C60);
     - after an OpenSpec bump, `pnpm exec openspec update`, then commit
       the regenerated skills;
     - after a `.node-version` bump, run the following and then
       `pnpm install`, so that better-sqlite3 fetches the matching
       prebuilt binary:
       ```bash
       nvm install "$(cat .node-version)" && nvm use "$(cat .node-version)" \
         && corepack enable
       ```
       **⚠ Corrected (2026-11-22):** this ended at `nvm use`; phase 0
       step 1 explains why `corepack enable` follows.
  8. **MCP servers:** the canonical list (C69).
  9. **Never:** commit `data/`, use `--no-verify`, edit accepted ADRs.
  - Keep **Purpose** from C03. **Status** now says the bootstrap is
    done, the plan is historical (ADR-0001) and new work goes through
    OpenSpec. Change the README's status line the same way.
  - `CLAUDE.md` stays exactly `@AGENTS.md`.
- **Commit:**

  ```text
  docs(repo): write full agents guide

  Document the commands, the architecture rules, the feature workflow with
  OpenSpec and the generators, the TDD gate, the commit message rules and
  the files that must not be edited. The bootstrap is marked done here
  and in the README.

  Refs: ADR-0002
  ```

#### C69 — MCP configuration

- **Do:**
  - Pin the two servers that the workspace doesn't already have, and
    check that the Angular CLI is a direct dependency, because
    `ng mcp` comes with it:
    ```bash
    pnpm add -D nx-mcp @playwright/mcp
    pnpm ls @angular/cli
    ```
    If it isn't listed, add `@angular/cli` as a devDependency, in the
    same major as `@angular/core`.
  - `.mcp.json` at the repo root. Claude Code reads it, and so does the
    Copilot agent in VS Code, which is why there is no
    `.vscode/mcp.json`. The top-level key must be `mcpServers`. The
    commands go through `cmd /c`, because `pnpm` is a `.cmd` shim on
    Windows:
    ```json
    {
      "mcpServers": {
        "nx-mcp": {
          "command": "cmd",
          "args": ["/c", "pnpm", "exec", "nx-mcp"]
        },
        "angular-cli": {
          "command": "cmd",
          "args": ["/c", "pnpm", "exec", "ng", "mcp"]
        },
        "playwright": {
          "command": "cmd",
          "args": ["/c", "pnpm", "exec", "playwright-mcp"]
        }
      }
    }
    ```
  - Add the list to AGENTS.md §8.
- **Verify:** start `claude` in the repo and approve the three project
  servers when it asks. Then `/mcp` shows all three connected.
  - Until you approve a server, `claude mcp list` shows it as
    `⏸ Pending approval`.
  - The Angular server finds projects through `angular.json`, which an
    Nx workspace doesn't have. Expect only its documentation tools,
    `get_best_practices` and `search_documentation`, to be useful.
- **Commit:**

  ```text
  chore(repo): configure mcp servers

  Configure the Nx, Angular CLI and Playwright MCP servers in .mcp.json,
  which Claude Code and VS Code both read. The Nx and Playwright servers
  are pinned as dev dependencies. The list is in AGENTS.md.
  ```

#### C70 — ADR-0021 and ADR-0022

- **Do:**
  - **0021: SDD with OpenSpec.**
    - OpenSpec is a pinned devDependency, run as `pnpm exec openspec`
      and never installed globally.
    - It installs skills only, invoked as `/openspec-propose` and so
      on. They are written once to `.agents/skills/` and mirrored into
      `.claude/skills/`, committed and never edited. Why
      `init --scope project` and `skillsScope: project` are needed.
    - Regenerate with `pnpm exec openspec update` after every OpenSpec
      bump. It needs Git and github.com.
    - Telemetry and the registry check are off (C64).
    - SDD from feature 1. The accepted consequence: the bootstrap
      itself isn't spec-driven.
    - The escalation rule, and the `config.yaml` digest policy.
  - **0022: AI-tool neutrality.**
    - `AGENTS.md` canonical; the `CLAUDE.md` pointer; nothing
      normative in `.claude/`, which is true from the first `.claude/`
      file, C04's write-adr skill, not just from this phase on.
    - The skills OpenSpec generates live in the tool-neutral
      `.agents/skills/`. `.claude/skills/` only mirrors them.
    - The MCP servers: one `.mcp.json` for Claude Code and VS Code, and
      pinned devDependencies rather than `@latest`.
- **Commit:**

  ```text
  docs(adr): add ADR-0021 and ADR-0022 on sdd and ai

  Record spec-driven development with OpenSpec from the first feature, and
  AI-tool neutrality with AGENTS.md as the canonical guide.
  ```

#### P9 — Open, merge and require the check

Push the branch and open the PR. As in P8, its body lives outside the
repo:

```bash
git push -u origin chore/openspec
cat > ../pr-body.md <<'EOF'
Adopt OpenSpec with its Claude Code skills, a config digested from the
ADRs, a CI validation job, the full AGENTS.md and the MCP servers.
ADR-0021 and ADR-0022 record the choices.
EOF
gh pr create \
  --title "chore(openspec): adopt openspec and ai tooling" \
  --body-file ../pr-body.md
```

Watch the checks, then merge:

```bash
gh pr checks --watch
gh pr merge --squash --delete-branch
```

The `openspec` job has now reported on the PR, so it can become a
required check. The ruleset update replaces the whole `rules` list, so
this sends every existing rule back with one more entry:

```bash
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)
ID=$(gh api "repos/$REPO/rulesets" -q '.[] | select(.name == "main") | .id')
gh api "repos/$REPO/rulesets/$ID" -q '{rules: [.rules[]
    | if .type == "required_status_checks"
      then .parameters.required_status_checks += [{context: "openspec"}]
      else . end]}' \
  | gh api -X PUT "repos/$REPO/rulesets/$ID" --input -
gh api "repos/$REPO/rulesets/$ID" -q '.rules[]
    | select(.type == "required_status_checks")
    | .parameters.required_status_checks[].context'
```

**Exit check:**

- The last command prints six names, `openspec` among them, and
  `openspec` is green in CI.
- In a **fresh** Claude Code session, typing `/openspec` lists the
  OpenSpec skills. Asking "how do I add a feature?" gets an answer from
  AGENTS.md that mentions the OpenSpec flow, the generators and the TDD
  gate.

---

## Phase 10 — First feature through OpenSpec (out of scope here)

1. Before `/openspec-propose`, settle the questions that feature 1
   needs: **IDs** (int vs UUIDv7; this unblocks `libs/common/core/types`
   and its branded IDs), **delete semantics**, and **uniqueness**.
   Each becomes an ADR or part of the spec; the escalation rule in
   ADR-0001 says which.
2. Create the branch with `git switch -c feat/<change-id>`, then run
   `/openspec-propose` for `collection/manage-publishers` with
   `side=both`.
3. Follow the tasks. Every library comes from
   `pnpm nx g @cbv/archkit:feature …`, and every behavioural task is
   gated.
4. The ADRs on covers and on the local runtime are written when those
   features arrive. The write-adr skill gives each the next free
   number.
5. When every task is done, run `/openspec-archive-change`, then push
   and open the PR as in P8.

---

## Appendix A — Progress checklist

| Phase | Commits | Done |
|---|---|---|
| 0 Prerequisites | — | ☑ |
| 1 Seed | C01–C06, P1 | ☑ |
| 2 Nx | C07–C10 | ☑ |
| 3 Strict/lint/format | C11–C15 | ☑ |
| 4 Apps, libs, generators, boundaries | C16–C43, X4 | ☐ |
| 5 Test infra | C44–C49 | ☐ |
| 6 Commit tooling | C50–C54 | ☐ |
| 7 CI + GitHub | C55–C59, P7a–c | ☐ |
| 8 Deps + security | C60–C63, P8 | ☐ |
| 9 OpenSpec + AI | C64–C70, P9 | ☐ |

## Appendix B — Decisions to make (in order of need)

No bootstrap decision is open. The questions that feature 1 needs
answered are in Phase 10. A new decision is marked **⚠ Decision** where
it first matters and listed here, in order of need.
