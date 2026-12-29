---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Composition roots

## Context and Problem Statement

`domain` and `application` import no framework (ADR-0012), yet Angular and Nest
have to create their classes and pass in what they need. Where are the layers
wired together, and what identifies a dependency?

## Considered Options

* One composition root per feature and side, with abstract classes as tokens
* One composition root in the app: rejected, it would know the inside of every
  feature.
* Interfaces with Angular's `InjectionToken`: rejected, `application` would have
  to import Angular.

## Decision Outcome

Chosen option: "One composition root per feature and side, with abstract classes
as tokens", because a feature wires itself, and an abstract class is plain
TypeScript that both frameworks accept as a token.

* **Ports.** A port is an abstract class in `domain` or `application`. It is the
  type and the injection token in one.
* **Values.** On the api, something that has no class of ours, such as the
  configuration or the database, has a `Symbol` as its token.
* **Use cases.** They are plain classes without decorators. The composition root
  creates them with a factory.
* **Place.** The root of a feature is in `infrastructure`, or in `presentation`
  when there is no `infrastructure`. On the api it is a Nest module, and on the
  web a function that returns the providers.
* **App.** The app imports the roots of the features and provides what they
  share, such as the database.

### Consequences

* Good, because use cases are tested with `new` and a fake, without a framework.
* Good, because both sides follow one pattern.
* Bad, because every use case needs a few lines of wiring.
