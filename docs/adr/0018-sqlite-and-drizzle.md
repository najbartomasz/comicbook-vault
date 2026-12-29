---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# SQLite and Drizzle

## Context and Problem Statement

The app stores the collection of one user on one machine. The data has to
survive restarts, keep its relations intact and be easy to back up. Which
database is used, and how does the api reach it?

## Considered Options

* SQLite with Drizzle and better-sqlite3
* PostgreSQL: rejected, it needs a server for a local app with one user.
* SQLite with another ORM: rejected, Drizzle stays closest to SQL and keeps the
  schema in TypeScript.

## Decision Outcome

Chosen option: "SQLite with Drizzle and better-sqlite3", because the data is one
file and needs no server.

* **Tables.** All of them are in `libs/api/db/schema`. The features import them
  from there.
* **Connection.** The app opens one connection, gives it to the features and
  closes it at shutdown. Foreign keys are enforced.
* **Migrations.** They are SQL files that `db-generate` writes from the schema
  and `db-migrate` applies. They are never written or edited by hand.
* **Files.** Environment variables set where the database and the cover images
  are. By default they are in `data/`, which git ignores.
* **Driver.** better-sqlite3 is a native module, so a new Node.js version is
  used only once there is a binary for it.

### Consequences

* Good, because there is no server to install, and a backup is a copy of files.
* Bad, because it does not suit many users who write at the same time.
* Bad, because all features share one schema library.
