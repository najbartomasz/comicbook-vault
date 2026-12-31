# comicbook-vault

[![CI](https://github.com/najbartomasz/comicbook-vault/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/najbartomasz/comicbook-vault/actions/workflows/ci.yml)
[![CodeQL](https://github.com/najbartomasz/comicbook-vault/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/najbartomasz/comicbook-vault/actions/workflows/codeql.yml)
[![Nightly](https://github.com/najbartomasz/comicbook-vault/actions/workflows/nightly.yml/badge.svg?branch=main)](https://github.com/najbartomasz/comicbook-vault/actions/workflows/nightly.yml)
[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen?logo=renovatebot)](https://docs.renovatebot.com)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-yellow)](https://www.conventionalcommits.org)

[![Quality gate](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=coverage)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=bugs)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Vulnerabilities](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Code smells](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Duplicated lines](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=duplicated_lines_density)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Maintainability](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Reliability](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)
[![Security](https://sonarcloud.io/api/project_badges/measure?project=najbartomasz_comicbook-vault&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=najbartomasz_comicbook-vault)

Track and catalog a personal comic book collection. The project is also
a place to practice spec-driven development, architecture decision
records and test-driven development.

## Prerequisites

- Node 26 LTS, in the exact version pinned in
  [`.node-version`](.node-version).
- pnpm 11, installed [standalone](https://pnpm.io/installation). It switches
  to the version that `packageManager` in `package.json` pins.
- Git.
- VS Code extensions: install the ones that
  [`.vscode/extensions.json`](.vscode/extensions.json) recommends.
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
pnpm nx run api:db-migrate
```

Then start the app:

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
