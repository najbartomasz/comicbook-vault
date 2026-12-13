---
status: accepted
date: 2026-12-13
decision-makers: Tomasz Najbar
---

# Angular frontend

## Context and Problem Statement

The web app is a single Angular application that every web library is built
for. How change detection, state, components, styling, rendering and data
loading work is decided once for all of them, because a library written for a
different model cannot be used by the app. The app is a personal tool that runs
locally, so it has no need for search-engine indexing or a server-rendered
first page.

Which Angular features and which UI toolkit do all web libraries and the app
use?

## Decision Drivers

* One simple model of change detection and state for all web code.
* No more runtime and build setup than the app needs.
* One UI toolkit with a theme, so screens look alike without custom styling.
* Data loading stays in infrastructure, so presentation keeps no HTTP client.

## Considered Options

* Zoneless Angular with signals, Angular Material and client-side rendering
* Angular with zone.js and RxJS for state
* Angular with server-side rendering
* Another UI toolkit, or hand-written styles

## Decision Outcome

Chosen option: "Zoneless Angular with signals, Angular Material and client-side
rendering", because it is the least machinery that fits a local single-user
app, and it keeps change detection explicit and simple. These rules apply:

* **Version.** The Angular version is the one pinned in `package.json`.
  Angular, Material and the Nx plugin are kept on versions that work together.
* **Zoneless.** The app does not use zone.js, and has no polyfill for it.
* **Signals.** Signals are the state primitive of components. No component
  holds state yet, so none uses them yet; the first one that does uses
  signals. Components use `OnPush` change detection.
* **Material with Material 3.** The UI toolkit is Angular Material, themed in
  `apps/web/src/styles.scss` with a Material 3 palette and the system tokens
  that it provides. The font is Roboto, loaded from the `@fontsource` package.
* **No server-side rendering.** The app is built as a client-side application.
  There is no server entry point and no pre-rendering.
* **`httpResource` in infrastructure only.** Web infrastructure loads data
  through Angular's `httpResource`, and nothing else in the web code touches
  HTTP. The module boundaries keep the HTTP client out of presentation. No
  library uses `httpResource` yet; the app only provides the HTTP client.

### Consequences

* Good, because there is one model of change detection to learn and to debug.
* Good, because a screen built from Material components follows one theme.
* Good, because the build has no server part to configure or run.
* Good, because data loading is in one place per feature, so presentation can
  be tested without HTTP.
* Bad, because every library has to be written for zoneless Angular, so code
  that relies on zone.js to notice changes does not work.
* Bad, because the app has no server-rendered first page, so it is blank until
  the script has loaded.
* Bad, because the app depends on Angular Material and on its releases.

### Confirmation

The app builds as a client-side application, and the web tests run in a real
browser. The module boundaries fail the lint when presentation imports the HTTP
client, and the Angular lint rules fail a component that is not `OnPush`.

## Pros and Cons of the Options

### Zoneless Angular with signals, Angular Material and client-side rendering

* Good, because it has the fewest moving parts.
* Good, because signals make the changes that a screen depends on visible.
* Bad, because libraries that assume zone.js cannot be used as they are.

### Angular with zone.js and RxJS for state

* Good, because it is the long-established model, with many examples.
* Bad, because zone.js patches the browser to find changes, which is
  implicit, and RxJS state needs more care to avoid leaks.

### Angular with server-side rendering

* Good, because the first page arrives already rendered.
* Bad, because it adds a server and a second way to run the app, for a tool
  that needs no indexing.

### Another UI toolkit, or hand-written styles

* Good, because it could look exactly as wanted.
* Bad, because hand-written styles cost time for every component, and another
  toolkit would have to be learned and kept in step with Angular.

## More Information

This follows [ADR-0009](0009-four-layer-architecture.md) and
[ADR-0010](0010-module-boundaries.md). Web tests run in a real browser, as
decided in [ADR-0008](0008-browser-testing-for-web-libraries.md).
