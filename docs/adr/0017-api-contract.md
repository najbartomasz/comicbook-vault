---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# API contract

## Context and Problem Statement

The web app and the api have to agree on the data they exchange. Types alone do
not check anything at run time, and a contract that is written twice drifts
apart. How is the contract defined?

## Considered Options

* Shared Zod schemas
* Shared interfaces with class-validator: rejected, every message is written
  twice.
* OpenAPI first, with generated clients: rejected, it adds a language and a
  build step for a single client.

## Decision Outcome

Chosen option: "Shared Zod schemas", because one schema gives the type, the
check at run time and the documentation.

* **Place.** The contract of a feature is in the `infrastructure` layer of its
  common library, in `<feature>.contract.ts`. Only the `infrastructure` layers
  of the feature import it.
* **Types.** They are inferred from the schemas and never written by hand.
* **Validation.** `nestjs-zod` checks every request against its schema. The
  first route with input proves this with a test that bad input is rejected.
* **Documentation.** The api serves an OpenAPI document that is generated from
  the schemas. Its version is raised when a change breaks clients.

### Consequences

* Good, because the type, the check and the documentation cannot disagree.
* Good, because the contract needs neither Angular nor Nest.
* Bad, because `nestjs-zod` has to keep up with new versions of Nest.
