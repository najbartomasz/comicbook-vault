---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# API contract

## Context and Problem Statement

The web app and the api exchange data, and both must agree on its shape. An
agreement that is only written down, or only typed, drifts: the type says one
thing and the server accepts another. Input also has to be checked when it
arrives, because types vanish at run time. The code that both sides share must
stay free of Angular and Nest.

How is the contract between the web app and the api defined, checked at run
time and documented?

## Decision Drivers

* One definition of each message, used by both sides.
* Input is checked at run time, and the types come from the same definition.
* The shared code imports no framework.
* The documentation of the api is generated, not written by hand.

## Considered Options

* Shared Zod schemas, with nestjs-zod and generated OpenAPI
* TypeScript interfaces shared by both sides, with class-validator in the api
* An OpenAPI document written first, with generated clients

## Decision Outcome

Chosen option: "Shared Zod schemas, with nestjs-zod and generated OpenAPI",
because one Zod schema gives the type, the run-time check
and the documentation, and Zod has no framework in it, so it fits in the common
side. These rules apply:

* **Where contracts live.** The contract of a feature is written as Zod schemas
  in the `infrastructure` folder of the common library of that feature, in a
  file named `<feature>.contract.ts`. The web and the api libraries of the
  feature import it from their infrastructure layers, which the side table and
  the layer rules allow. Presentation does not import it. For a feature on both
  sides, the `feature` generator creates one empty contract file, in its common
  library.
* **Types come from schemas.** A TypeScript type of a message is inferred from
  its schema and not written again.
* **Validation in the api.** `nestjs-zod` turns a schema into a DTO class for
  Nest. A global validation pipe checks every request against its schema, and
  a request that does not match is rejected.
* **Documentation.** The api publishes an OpenAPI document under
  `/api/docs`, built from the same schemas, with `/api/docs-json` for the raw
  document. It carries a version of the contract, which is raised on purpose
  when a change breaks clients.
* **The health response.** The response of the health endpoint is defined in
  the api app itself, with a schema, because the endpoint is not a feature and
  has no common library.
* **Input needs a rejection test.** No route takes input yet, so the validation
  pipe has not been exercised by a test of its own. The first route with a body,
  query or path parameters comes with a test that bad input is rejected.

### Consequences

* Good, because a message is defined once, and its type, its run-time check and
  its documentation cannot disagree.
* Good, because the contract can be imported on the web side without Nest or
  Angular.
* Good, because the OpenAPI document shows what the api really accepts.
* Bad, because the shared code depends on `zod` and the api on `nestjs-zod`,
  and `nestjs-zod` decides which Nest line the api can use.
* Bad, because the module boundaries ban the Angular and Nest packages from the
  common side but do not name `nestjs-zod`, so keeping it out of shared code is
  a convention until a rule is added.
* Bad, because the validation pipe is untested until the first route with input
  exists.

### Confirmation

The consistency tests allow no layer folder other than `infrastructure` in the
common library of a feature, and the module boundaries keep the Angular and
Nest packages out of the common side. The integration tests read the OpenAPI
document.

## Pros and Cons of the Options

### Shared Zod schemas, with nestjs-zod and generated OpenAPI

* Good, because one definition gives type, check and documentation.
* Good, because it is plain TypeScript with no framework.
* Bad, because it ties the api to `nestjs-zod`.

### TypeScript interfaces shared by both sides, with class-validator in the api

* Good, because it is the most common Nest setup.
* Bad, because the interface and the validation classes are written twice and
  can disagree, and the decorators cannot be shared with the web side.

### An OpenAPI document written first, with generated clients

* Good, because the document is the single source, and clients in any language
  can be generated.
* Bad, because it adds a generation step and a second language to maintain, for
  a project with one web client.

## More Information

This follows [ADR-0009](0009-four-layer-architecture.md), which puts the
contract in the common side, and [ADR-0010](0010-module-boundaries.md), which
keeps frameworks out of it. The server setup is in
[ADR-0013](0013-nestjs-on-express.md).
