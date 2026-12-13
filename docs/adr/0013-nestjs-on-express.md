---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# NestJS on Express

## Context and Problem Statement

The api is a server application whose business rules must stay free of
frameworks, while the server itself needs dependency injection, routing and
configuration. Nest decorators need compiler settings that conflict with the
ones Angular uses, and Nest reads the types of constructor parameters at run
time, which interacts with how imports are written and how the code is built.

Which server framework does the api use, and how are it, its build and its
wiring set up so that they work with the strict compiler and the layer rules?

## Decision Drivers

* Dependency injection and modules that match the way features are composed.
* Decorator settings that do not leak into the web code.
* The strict compiler settings still hold for the api.
* The tests start the app with the same setup as production.
* The api is a local single-user server, so it needs nothing exotic.

## Considered Options

* NestJS on Express
* NestJS on Fastify
* Express, or another small framework, wired by hand

## Decision Outcome

Chosen option: "NestJS on Express", because Nest's modules and dependency
injection fit the composition roots of the architecture, and Express is its
default and best supported platform. These rules apply:

* **Address.** The api serves every route under `/api`. It listens on the host
  and port from the environment variables `CBV_HOST` and `CBV_PORT`, which
  default to the local address and port 3000, so that it is not reachable from
  other machines unless that is asked for.
* **Decorator settings.** Nest's `experimentalDecorators` and
  `emitDecoratorMetadata` are set only in `tsconfig.api.json`. Angular's own
  `experimentalDecorators` is set only in `tsconfig.web.json`. Neither side
  inherits the other's.
* **Build.** The api keeps the `module: preserve` setting that it inherits, and
  webpack produces the CommonJS bundle. Switching the module setting to
  CommonJS fails under `verbatimModuleSyntax`, and esbuild does not emit
  decorator metadata.
* **Value imports.** Nest reads constructor parameter types at run time, so a
  class that Nest injects stays a real import and not a type-only import. The
  lint rule for type imports knows this when both decorator flags are set. By
  convention every constructor parameter of a class that Nest instantiates, such
  as a controller or an adapter, also has an explicit `@Inject(Token)`. Use
  cases do not, as described in the composition root decision.
* **Wiring.** Ports are wired with `useFactory` and `inject` in the composition
  roots, as [ADR-0007](0007-composition-root-pattern.md) describes. The app
  module registers the database providers and the global validation pipe, and
  the `feature` generator adds the module of each api feature to its imports.
* **One app setup.** `configureApp` sets the global prefix, the shutdown hooks
  and the API documentation. The entry point and the integration tests both
  call it, so a test runs the same setup as production.
* **The health endpoint.** `GET /api/health` runs a trivial query against the
  database and answers `{"status":"ok"}`. It is a technical endpoint of the
  composition root in `apps/api` and not a feature, so it is the one place
  where the app itself holds a controller. The web app shows no health screen.
  The endpoint can be checked by hand through the web dev server's proxy.
* **Nest stays one major line back.** The Nest packages are on the major line
  that `nestjs-zod` supports, which is one behind the latest at the time of
  writing, as pinned in `package.json`. The pin is revisited when `nestjs-zod`
  supports the newer line.

### Consequences

* Good, because Nest's modules and injection match the composition roots, and
  its testing tools can start the real app.
* Good, because the decorator settings are in one file for the api and cannot
  leak into the web code.
* Good, because the integration tests and the running app share one setup.
* Bad, because decorators need metadata at run time, so the build must keep
  webpack and the type-import rule has an exception for injected classes.
* Bad, because the Nest packages are held back one major line until
  `nestjs-zod` follows, so newer Nest features are not available.

### Confirmation

The api builds with webpack, and its tests start the app through
`configureApp`, including a test of the health endpoint. The type check fails
if `experimentalDecorators` is missing from the api settings.

## Pros and Cons of the Options

### NestJS on Express

* Good, because Express is Nest's default platform and the one its libraries
  and examples assume.
* Good, because modules and injection fit the architecture.
* Bad, because Nest brings decorators, metadata and a build setup of its own.

### NestJS on Fastify

* Good, because Fastify is faster.
* Bad, because the speed is not needed for a local single-user app, and some
  Nest libraries support Express first.

### Express, or another small framework, wired by hand

* Good, because there is less framework to learn.
* Bad, because injection, modules, validation and API documentation would have
  to be built by hand, and the composition roots would have nothing to plug
  into.

## More Information

This follows [ADR-0009](0009-four-layer-architecture.md) and
[ADR-0007](0007-composition-root-pattern.md). The contract and the database
that the api serves are decided in [ADR-0014](0014-api-contract.md) and
[ADR-0015](0015-sqlite-with-drizzle.md).
