---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# NestJS

## Context and Problem Statement

The api needs routing, configuration and dependency injection, while its
business rules stay free of frameworks (ADR-0012). Which framework does it use,
and how is it set up?

## Considered Options

* NestJS on Express
* NestJS on Fastify: rejected, its speed is not needed for one user, and Express
  is Nest's default.
* Express alone: rejected, modules, injection and validation would be built by
  hand.

## Decision Outcome

Chosen option: "NestJS on Express", because its modules fit the composition
roots (ADR-0014).

* **Address.** Every route is under `/api`. The api listens only on the local
  machine unless `CBV_HOST` says otherwise.
* **Injection.** Every constructor parameter that Nest injects has an explicit
  `@Inject(Token)`. The branches that the compiler adds for decorators then stay
  covered by tests.
* **Build.** webpack bundles the api with the TypeScript compiler, because Nest
  needs the decorator metadata that it writes.
* **Configuration.** It comes from environment variables and is checked at the
  start. An invalid value stops the app with a readable message.
* **One setup.** `main.ts` and the integration tests set the app up with the
  same function.
* **Health.** `GET /api/health` checks the database. It is technical and not a
  feature, so its controller is in the app.

### Consequences

* Good, because the tests start the app as it really runs.
* Bad, because Nest needs decorators and metadata, which limits the choice of
  build tools.
