---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Angular

## Context and Problem Statement

All web libraries have to follow the same model of state, rendering and styling,
or they do not work together. The app runs locally for one user, so search
engines and a fast first page do not matter. How is Angular used?

## Considered Options

* Zoneless Angular with signals and Angular Material
* Angular with zone.js and RxJS for state: rejected, changes are detected
  implicitly, and there is more to learn.
* Angular with server-side rendering: rejected, it adds a server that a local
  app does not need.
* Another UI toolkit or our own styles: rejected, it is more work to keep up
  with Angular.

## Decision Outcome

Chosen option: "Zoneless Angular with signals and Angular Material", because it
has the fewest parts for a local app with one user.

* **Change detection.** The app runs without zone.js, and components use
  `OnPush`.
* **State.** Components keep their state in signals.
* **UI.** Angular Material, with its theme set in `apps/web/src/styles.scss`.
* **Rendering.** In the browser only.
* **HTTP.** Only `infrastructure` makes HTTP calls. It loads data with
  `httpResource`.

### Consequences

* Good, because there is one model of state to learn and debug.
* Good, because screens look alike without styles of our own.
* Bad, because a library that needs zone.js cannot be used.
