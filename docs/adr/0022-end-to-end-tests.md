---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# End-to-end tests

## Context and Problem Statement

End-to-end tests have to run the real web app, api and database together, and
must never touch the real collection. What do they run against?

## Considered Options

* Fresh servers and a temporary database for each run
* Development servers that are already running: rejected, they use the real
  collection.
* One database per test worker: rejected, each would need its own api.
* The web app with a fake api: rejected, it skips the api and the database.

## Decision Outcome

Chosen option: "Fresh servers and a temporary database for each run", because it
is safe and tests everything together with little setup.

* **Servers.** Playwright starts its own api and web servers, on other ports
  than development, and never uses running ones.
* **Data.** The database and the cover images are in a temporary folder. The
  migrations run before the api starts.
* **Tests.** They run in parallel and share the database, so each one creates
  data with unique names and does not count all records.
* **Browsers.** Chromium by default, and all of Playwright's browsers in the
  nightly run.

### Consequences

* Good, because the real collection is safe.
* Good, because every run also tests the migrations.
* Bad, because every run waits for two servers to start.
* Bad, because a test cannot expect an empty database.
