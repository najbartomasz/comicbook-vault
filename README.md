# comicbook-vault

Track and catalog a personal comic book collection. The project is also
a place to practice spec-driven development, architecture decision
records and test-driven development.

Status: bootstrapping. The plan is in
[docs/bootstrap-plan.md](docs/bootstrap-plan.md).

## Prerequisites

- Node 24 LTS, in the exact version pinned in
  [`.node-version`](.node-version).
- pnpm, installed through Corepack (`corepack enable`), which ships with
  Node 24.
- Git.
- VS Code extensions: Angular Language Service, ESLint, Prettier, Vitest,
  Playwright Test and Nx Console.
- The GitHub CLI (`gh`), logged in with the `repo` and `workflow` scopes.
- gitleaks, which the pre-commit hook runs to block secrets. It is a system
  tool, not an npm package. Install it from its
  [releases page](https://github.com/gitleaks/gitleaks/releases) or with
  your package manager, then check that `gitleaks git --help` works. A
  release without the `git` command is too old for the hook.
