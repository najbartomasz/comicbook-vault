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
