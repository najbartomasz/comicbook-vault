# comicbook-vault

Track and catalog a personal comic book collection. The project is also
a place to practice spec-driven development, architecture decision
records and test-driven development.

## Prerequisites

- Node 26 LTS, in the exact version pinned in
  [`.node-version`](.node-version).
- pnpm 11, installed [standalone](https://pnpm.io/installation). It switches
  to the version that `packageManager` in `package.json` pins.
- Git.
- VS Code extensions: Angular Language Service, ESLint, Prettier, Vitest,
  Playwright Test and Nx Console.
- The GitHub CLI (`gh`), logged in with the `repo` and `workflow` scopes.
- gitleaks, which the pre-commit hook runs to block secrets. It is a system
  tool, not an npm package. Install it from its
  [releases page](https://github.com/gitleaks/gitleaks/releases) or with
  your package manager, then check that `gitleaks git --help` works. A
  release without the `git` command is too old for the hook.

## Install

```bash
pnpm install
pnpm exec playwright install chromium
git config commit.template .gitmessage
```

On Linux, add `--with-deps` to the Playwright command if Chromium does not
start.

## Run

Create the database once, and run the migration again after pulling a new
one:

```bash
mkdir data
pnpm nx run api:db-migrate
```

If `data` already exists, skip `mkdir`. Then start the app:

```bash
pnpm nx serve web
```

This starts the API too. Open <http://localhost:4200>.

## Check

Stop `serve` first, or the end-to-end run times out waiting for its own
servers.

```bash
pnpm nx run-many -t lint typecheck test build
pnpm nx format:check
pnpm exec markdownlint-cli2
pnpm nx run-many -t e2e
```
