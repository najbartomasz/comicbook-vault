---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# SQLite with Drizzle

## Context and Problem Statement

The app keeps a personal collection of comic books for one user on one
machine. The data needs a store that survives restarts, enforces relations
between records, can be backed up easily, and can be changed over time without
losing data. The business rules must not depend on the database, and the
tables must stay in one place.

Which database and access layer does the api use, where do the tables and
migrations live, and how is the connection set up?

## Decision Drivers

* No database server to install, run or secure.
* The data is one file that can be copied as a backup.
* Tables, queries and migrations are typed and written in TypeScript or plain
  SQL.
* Relations are enforced by the database.
* The api needs no more than a single user and a single machine.

## Considered Options

* SQLite with Drizzle ORM and better-sqlite3
* PostgreSQL
* SQLite with another access layer

## Decision Outcome

Chosen option: "SQLite with Drizzle ORM and better-sqlite3", because a single
file database needs no server, Drizzle describes tables and queries in
TypeScript and keeps plain SQL migrations, and better-sqlite3 is a fast,
synchronous driver for it. These rules apply:

* **One schema library.** All tables are defined in one library,
  `libs/api/db/schema`, in `src/infrastructure/schema.ts`. Features import the
  tables through its `infrastructure` alias. It also exports the `DATABASE`
  injection token and the `Database` type.
* **One connection.** The composition root of the api, `database.providers.ts`,
  creates the connection with `useFactory` from the configuration, creates the
  folder of the database file if needed, and closes the connection when the
  app shuts down. The raw connection is private to that file.
* **Pragmas.** Foreign keys are switched on explicitly, although the driver
  builds SQLite with them on, so that the setting is visible. The journal mode
  is the write-ahead log.
* **Migrations.** Drizzle Kit generates SQL migrations from the schema into
  `apps/api/migrations`. The Nx targets `db-generate` and `db-migrate` of the
  api project create and apply them. The first migration is a baseline that
  creates nothing, because the migration tooling fails on an empty folder; the
  first feature that needs a table adds the first real migration.
* **Where the data is.** The database file and the folder for cover images come
  from `CBV_DB_PATH` and `CBV_COVERS_DIR`, which default to `data/vault.db` and
  `data/covers` below the working directory. The configuration is checked when
  the app starts, and an invalid value stops it with every problem listed. The
  `data/` folder and database files are ignored by git and never committed.
* **The native driver.** better-sqlite3 is a native module that ships prebuilt
  binaries and has no install script, so no compiler is needed. The workspace
  does not let it run build scripts. The risk is a platform or Node.js version
  without a prebuilt binary, so this is checked again before a Node.js
  upgrade.

### Consequences

* Good, because there is no database server to run, and a backup is a copy of
  one file.
* Good, because tables and queries are typed, and migrations are plain SQL that
  can be read in review.
* Good, because the tables are in one library, so a change to the schema is
  found in one place.
* Bad, because SQLite and a synchronous driver suit one user on one machine
  and would not suit many concurrent writers.
* Bad, because a native module may have no prebuilt binary for a new platform
  or Node.js version.
* Bad, because all features share one schema library, so it grows with every
  table.

### Confirmation

The api tests start the app against a temporary database file and check the
write-ahead log setting. Migrations are applied with `db-migrate`, and no test
applies them yet. The foreign key setting has no test yet: a test that violates
a relation comes with the first table that has a reference.

## Pros and Cons of the Options

### SQLite with Drizzle ORM and better-sqlite3

* Good, because it needs no server, and the data is one file.
* Good, because the schema is TypeScript and the migrations are SQL.
* Bad, because it is limited to one machine and few writers.

### PostgreSQL

* Good, because it handles many users and has more features.
* Bad, because it needs a server, which means installing and running one or a
  container, for a single-user local app.

### SQLite with another access layer

* Good, because it keeps the single file.
* Bad, because other layers either generate more than is needed or give less
  control of the SQL, and Drizzle fits the TypeScript-first approach.

## More Information

This follows [ADR-0010](0010-module-boundaries.md), whose rules keep the
database packages out of the web side, and the server decision in
[ADR-0013](0013-nestjs-on-express.md). The
Drizzle configuration is `apps/api/drizzle.config.ts`.
