---
status: accepted
date: 2026-12-04
decision-makers: Tomasz Najbar
---

# Composition Root Pattern

## Context and Problem Statement

The purity bans enforce that domain and application layers import no external
packages. Domain and application code must remain framework-free, with no
@Injectable, no @Inject, no Angular or Nest. This requires wiring ports to
implementations outside these layers, in a composition root where the framework
meets the pure code.

Both Angular and Nest need dependency injection, but the approaches differ:
Angular has inject() and providers arrays, while Nest has @Module decorators.
The choice of tokens (abstract classes, symbols, or InjectionToken) affects
whether domain code stays framework-free.

## Decision Drivers

- Domain and application must import no framework packages (enforced by
  boundaries policies)
- Tokens must be plain TypeScript that both frameworks accept
- Wiring complexity should stay in infrastructure, not spread across layers
- Each feature should be independently composable
- The pattern must work on both the api side (Nest) and web side (Angular)

## Considered Options

* Abstract classes as tokens
* Symbols on api, Angular InjectionToken on web
* App-only composition root
* Per-feature composition root
* No Angular in web infrastructure
* Angular allowed in web infrastructure

## Decision Outcome

**Chosen options**: Abstract classes, per-feature roots, Angular in web
infrastructure.

Use abstract classes as dependency injection tokens on both sides. Each feature
has a composition root in its outermost layer (infrastructure when it exists,
presentation otherwise): a Nest @Module on api, a provideFeature() function
returning EnvironmentProviders on web. The app (AppModule or app.config.ts) is
the root of roots that imports all features.

Angular is allowed in web infrastructure. The HttpClient and httpResource need
an injection context, and adapters in infrastructure are the natural place for
them.

### Consequences

* Good, because domain and application remain framework-free, testable with plain
  `new UseCase(fake)`
* Good, because tokens are plain TypeScript with no runtime cost
* Good, because each feature is independently wirable and can be tested in
  isolation
* Good, because the pattern is symmetric between api and web sides
* Good, because no third-party DI container is needed (tsyringe, inversify)
* Bad, because every feature root has boilerplate (useFactory, inject/deps,
  useExisting)
* Bad, because abstract classes cannot enforce constructor signatures
* Bad, because httpResource in the application layer becomes impossible (ports
  must return Promise, not Signal)
* Neutral, because controllers and components still use the framework's injector
  (no plain construction)
* Neutral, because tests of composition roots need the container; use-case tests
  do not

### Confirmation

The pattern was confirmed through examples in tmp/composition-root-api-example.md
and tmp/composition-root-web-example.md. Future feature generators will scaffold
the per-feature root files.

The @Inject(Token) coverage rule narrows to "classes Nest instantiates"
(controllers, adapters), not use cases.

One finding from review: apps/api/src/app/app.module.ts spreads
databaseProviders into AppModule, so feature modules cannot see the DATABASE
token. The fix is a @Global() DatabaseModule that exports DATABASE. This should
be done before the first feature with a repository.

## Pros and Cons of the Options

### Abstract classes as tokens

* Good, because both frameworks accept them, domain stays framework-free, no
  runtime cost
* Bad, because they cannot enforce constructor signatures
* Neutral, because the port and token are the same class

### Symbols on api, InjectionToken on web

* Good, because type-safe on both sides
* Bad, because Angular's InjectionToken lives in @angular/core, so application
  would import it and break the purity ban

### App-only composition root

* Good, because one place to see all wiring
* Bad, because a central registry couples all features and the app imports all
  adapters

### Per-feature composition root

* Good, because wiring stays close to adapters and features are independently
  composable
* Bad, because more files are needed

### No Angular in web infrastructure

* Bad, because HttpClient needs an injection context, so pushing it to
  presentation violates the layer rule

### Angular allowed in web infrastructure

* Good, because adapters can use HttpClient and httpResource naturally
* Bad, because none identified

## More Information

See tmp/composition-root-api-example.md and
tmp/composition-root-web-example.md for minimal examples of how the roots look
on each side.

The bootstrap plan's mention of @angular/core in the web application layer
contradicts the purity bans. The plan stays unedited, and this ADR supersedes
it.
