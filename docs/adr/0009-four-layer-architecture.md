---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# Four-layer architecture

## Context and Problem Statement

The product has a web app (Angular), an api (Nest) and code that both sides
share. Without a fixed structure, features grow into each other, framework code
leaks into business rules, and the web app ends up calling several backends
directly. The structure has to be simple enough to check with tools and to
create with generators.

How should the code be divided into libraries and layers, so that features stay
independent and business rules stay free of frameworks?

## Decision Drivers

* Business rules (domain and application) stay free of frameworks.
* Boundaries are checked by lint, not by review.
* A feature can be changed or removed without touching other features.
* New libraries come from generators, so their shape must be regular.
* The web app has one backend to talk to, now and when more services exist.

## Considered Options

* One library per feature and side, with the layers as folders
* One library per layer
* One library per feature, with no split by side

## Decision Outcome

Chosen option: "One library per feature and side, with the layers as folders",
because a library is the feature and holds up to four layers. A feature stays
in one place on each side, and the lint rules get one regular shape to check.
These rules apply:

* **Sides.** `web` (Angular), `api` (Nest) and `common`. Common holds only what
  both sides share: the contract of a feature, and shared domain types such as
  branded ids. The shared types library is planned, and is created with the
  first feature that needs it.
* **Layers.** `domain`, `application`, `infrastructure` and `presentation`.
  Each is a folder `src/<layer>/` with an `index.ts` as its public API. The api
  side has no presentation; controllers are api infrastructure.
* **Layout.** One library per feature and side, at
  `libs/<side>/<scope>/<feature>`. A feature uses the same `<scope>/<feature>`
  path on each side it exists on. A feature on both sides has a web, an api
  and a common library, and the common one holds only the contract, in
  `infrastructure`. A feature may also exist on one side only.
* **Minimum layers.** A web library has at least `application` and
  `presentation`. An api library has at least `application` and
  `infrastructure`. The other layers are optional, and are added later, one at
  a time, with the `layer` generator.
* **No feature imports another feature.** A feature may import itself and the
  shared scopes `core` and `db`. A screen that shows several features is a page
  in the app that composes them.
* **Pages only compose.** A page in `apps/web/src/app/pages` binds the inputs
  and outputs of components and navigates. It has no services, no HTTP calls
  and no business logic.
* **The app owns routing.** Routes live in the app. The feature generator adds
  a lazy route to the page with a placeholder path, because URLs belong to the
  app. Presentation may use `RouterLink` from `@angular/router` and nothing
  else from it, because pages own navigation. How lint enforces this is part of
  the module boundaries decision.
* **One gateway.** `apps/api` is the only backend process the web app calls. A
  future service with its own responsibility, such as a crawler that checks
  comic availability, is its own app. Api calls it over HTTP and the web app
  never does. Api owns any WebSocket connection to the browser and relays the
  progress of a service it called. Such a service gets its own tag value,
  `side:service`, and not `side:api`. That lets the dependency rules stop every
  project, api included, from importing a service's code, so the HTTP-only
  boundary is enforced and not just a convention. No service exists yet. This
  only reserves the vocabulary and the rule for when one is proposed.

### Consequences

* Good, because the dependency rules can be checked by lint and by tests, so a
  broken boundary fails the build.
* Good, because a feature is easy to find: its code is in one library per side,
  at a predictable path.
* Good, because generators can create every library and layer in the same
  shape.
* Good, because the web app has a single backend, so a future service can be
  added behind api without changing the web app.
* Bad, because a feature has up to three libraries and a barrel file per layer,
  which is more files than a flat structure.
* Bad, because a screen that shows several features needs a page in the app to
  compose them, instead of one feature importing another.
* Bad, because a service behind the gateway needs a new tag value and a new
  dependency rule before it can be added.

### Confirmation

The module boundaries, with the canary cases that check each rule, fail the lint
when a layer, a side or a feature imports what it must not. A consistency test
in `tools/archkit` checks the tags of every library, and the generator tests
check the shape of what the `feature` and `layer` generators create.

## Pros and Cons of the Options

### One library per feature and side, with the layers as folders

* Good, because a feature is one unit per side, and its layers are checked
  inside the library as well as between libraries.
* Good, because the number of libraries grows with features and not with
  layers.
* Bad, because Nx cannot see imports between the layer folders of one library,
  so a second tool has to check them.

### One library per layer

* Good, because Nx tags alone can enforce the layer rules.
* Bad, because a feature is spread over up to four libraries, so adding or
  removing one touches many places.
* Bad, because the number of libraries is the number of features times the
  number of layers.

### One library per feature, with no split by side

* Good, because it has the fewest libraries.
* Bad, because web and api code would share a library, so Angular, Nest and
  database code could end up imported on the wrong side.

## More Information

The boundary rules are in `eslint/module-boundaries.mjs`, and the generators are
in `tools/archkit`. The composition root pattern, which wires the layers
together, is in [ADR-0007](0007-composition-root-pattern.md).
