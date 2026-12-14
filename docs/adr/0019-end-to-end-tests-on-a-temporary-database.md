---
status: accepted
date: 2026-12-14
decision-makers: Tomasz Najbar
---

# End-to-end tests on a temporary database

## Context and Problem Statement

The app is a web front end, an api and a SQLite file that holds the real
collection in `data/vault.db`. An end-to-end run must test the whole stack and
must never touch the collection.

## Decision Drivers

* The real collection is never read or written.
* The same app and api as development, through the dev proxy.
* Tests run in parallel, and a cached result follows api changes.

## Considered Options

* Dev servers that are already running
* Fresh servers and one temporary database per run
* One database per Playwright worker
* The web app alone, with the api mocked in the browser

## Decision Outcome

Chosen option: "Fresh servers and one temporary database per run", because it
keeps the collection safe and tests the real stack with little setup. These
rules apply:

* **Servers.** Playwright starts its own api and web servers on ports
  different from the dev ones and never reuses a running server.
* **Data.** The database and the covers folder live in one temporary folder
  per run. The api's server command applies the migrations before serving.
* **Isolation.** The web server starts without its `api:serve` dependency,
  which would use the real database.
* **Tests.** They create uniquely named data and never assert global counts,
  and review enforces it.
* **Caching.** `web-e2e` depends on `api`, so Nx's cached `e2e` result and
  `nx affected` follow api changes.
* **Browsers.** Chromium only for now. The specs are linted with the
  Playwright rules.

### Consequences

* Good, because the real collection is safe and the whole stack runs through
  the dev proxy.
* Bad, because each run starts two servers.
* Bad, because tests share one database per run and cannot assume it is empty.
* Bad, because every load of the Playwright config creates a temporary folder,
  including Nx's project graph runs, so empty folders pile up in the OS temp
  folder.

### Confirmation

`nx e2e web-e2e` is green and `data/vault.db` keeps its modification time. The
smoke spec reaches the api health check through the web proxy.

## Pros and Cons of the Options

### Dev servers that are already running

* Good, because there is nothing to start.
* Bad, because they use the real database.

### Fresh servers and one temporary database per run

* Good, because it is simple and safe.
* Bad, because tests share data.

### One database per Playwright worker

* Good, because tests are fully isolated.
* Bad, because it needs one api per worker.

### The web app alone, with the api mocked in the browser

* Good, because it is fast.
* Bad, because it skips the api and the proxy.

## More Information

ADR-0015 says no test applies the migrations yet; the e2e run now does.
Revisit the per-run database with a new ADR if it hurts in the first feature.
