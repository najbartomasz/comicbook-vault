---
status: accepted
date: 2026-12-08
decision-makers: Tomasz Najbar
---

# Browser testing for web libraries

## Context and Problem Statement

Web libraries need a way to run their unit tests. The web app already runs
its tests in Chromium through Angular's unit-test builder. The bootstrap plan
suggested the Analog Vitest runner with jsdom for libraries instead. That would
build and run the tests of libraries in a second way, next to the app's.

Angular's unit-test builder needs a build target, and a library has none.
Without one the builder fails with "Could not load build target options". The
builder accepts the targets of two builders, `@angular/build:application` and
`@angular/build:ng-packagr`. The question is which build target the tests of a
library use, or whether libraries should use a different tool altogether.

## Decision Drivers

* One way to build and run tests for the whole web side.
* Tests run in a real browser, not in an emulated DOM.
* A library does not depend on the app's build.
* The feature generator can write the setup, so every library gets the same
  one.
* Little extra tooling and configuration.

## Considered Options

* Analog Vitest runner
* Angular unit-test builder, pointed at the app's build target
* Angular unit-test builder, with libraries buildable through ng-packagr
* Angular unit-test builder, with a build target of its own in each library
* Playwright component testing
* Storybook

## Decision Outcome

Chosen option: "Angular unit-test builder, with a build target of its own in
each library", because it keeps one way to build and run tests, runs them in a
real browser, and leaves a library independent of the app without making it
buildable. These rules apply:

* **Real browser.** Web libraries run their tests in Chromium through Angular's
  unit-test builder, as the app does.
* **Two targets.** Each web library with specs has a `test-build` target, built
  from its spec tsconfig, and a `test` target that uses it as its build target.
  The feature generator writes both, and a hand-made library gets them with its
  first spec. `test-build` is not a real build and is not run on its own.
* **No jsdom, no Analog.** jsdom and the Analog packages are not used, and no
  other test tool is added for web libraries.
* **No screenshot tests yet.** The generator does not set them up. They need a
  decision of their own first (see More Information).

### Consequences

* Good, because tests run against real browser behaviour, so an emulated DOM
  cannot hide a bug.
* Good, because the app and the libraries build and run their tests the same
  way.
* Good, because a library has no tie to the app's styles, assets or build.
* Good, because the feature generator writes the whole setup, so every library
  gets the same one.
* Bad, because each web library carries an extra `test-build` target in its
  project.json.
* Bad, because the browser must be installed wherever the tests run, and
  starting it costs more per run than an emulated DOM.
* Bad, because screenshot tests have to wait for a decision on where their
  baselines live.
* Neutral, because `test-build` exists only to satisfy the builder.

### Confirmation

The spec of the feature generator checks the two targets, the spec tsconfig and
the reference to it from `tsconfig.json`. When this record was written, a
generated library with one spec also passed its `test`, `typecheck` and `lint`
targets in Chromium. That run is not repeated automatically.

## Pros and Cons of the Options

### Analog Vitest runner

* Good, because its documented setup runs in jsdom, which needs no browser
  install.
* Bad, because it builds the tests with the Analog Vite plugin, a second
  pipeline next to the app's Angular build.
* Bad, because its documented setup runs in jsdom, which emulates the DOM, and
  its documentation calls browser testing experimental.

### Angular unit-test builder, pointed at the app's build target

* Good, because libraries need no target of their own.
* Bad, because the app's styles and assets leak into the tests of a library.
* Bad, because every library is tied to the app's build.

### Angular unit-test builder, with libraries buildable through ng-packagr

* Good, because it is a build target the builder supports, and a real build.
* Bad, because every library needs ng-packagr configuration and an entry file,
  and the libraries have none: each layer is exposed through its own alias.
* Bad, because the build output is never used.

### Angular unit-test builder, with a build target of its own in each library

* Good, because it keeps the app's way of building and running tests, in a real
  browser.
* Good, because a library does not depend on the app.
* Good, because the feature generator can write it for every library.
* Bad, because every library carries a `test-build` target that is not a real
  build.

### Playwright component testing

* Good, because it runs in real browsers.
* Bad, because its documentation names no Angular support, so the page that
  renders the components would be written by hand.
* Bad, because it is a second tool next to the app's.

### Storybook

* Good, because it shows components in isolation, which also helps during
  development.
* Bad, because it is a second tool with its own configuration, build and
  dependencies.
* Bad, because it tests only what has a story, so the use cases and services in
  libraries would still need a runner.

## More Information

Screenshot tests would work through the same builder, but they need their own
decision first. By default, baseline images are named after the browser and the
operating system, so each platform needs its own, and CI covers both Linux and
Windows. The `.gitignore` also ignores `__screenshots__/`, where the baselines
are written. A later ADR settles where baselines live before the generator sets
any up.

The bootstrap plan names the Analog runner and jsdom for web libraries. The plan
stays unedited. Where it differs, this ADR is authoritative (ADR-0001).
