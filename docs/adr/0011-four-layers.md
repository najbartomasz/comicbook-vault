---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Four layers

## Context and Problem Statement

Without a fixed structure, features grow into each other and framework code
leaks into business rules. How is the code divided into libraries and layers?

## Considered Options

* One library per feature and side, with layers as folders
* One library per layer: rejected, a feature would be spread over many
  libraries.
* One library per feature for all sides: rejected, web and api code would mix.

## Decision Outcome

Chosen option: "One library per feature and side, with layers as folders",
because a feature stays in one place on each side, and every library has the
same shape.

* **Sides.** `web`, `api` and `common`. Common holds only what both sides share:
  contracts and shared domain types.
* **Libraries.** `libs/<side>/<scope>/<feature>`. A feature has the same scope
  and name on each side.
* **Layers.** Folders in `src/`: `domain` for business rules, `application` for
  use cases, `infrastructure` for HTTP, the database and controllers, and
  `presentation` for components. Only web has `presentation`. The `index.ts` of
  a layer is its public API.
* **Minimum.** A web feature has at least `application` and `presentation`, an
  api feature at least `application` and `infrastructure`. Libraries of the
  shared scopes have only the layers they need.
* **Independence.** A feature imports only itself and the shared scopes `core`
  and `db`.
* **Pages.** The routes and pages are in `apps/web`. A page puts components
  together and navigates. It has no services, HTTP calls or business logic, and
  a screen of several features is a page.
* **One backend.** The web app calls only `apps/api`.

### Consequences

* Good, because a feature can be changed or removed without touching others.
* Good, because business rules can be tested without a framework.
* Bad, because a small feature still has several libraries and folders.
