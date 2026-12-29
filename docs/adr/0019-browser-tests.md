---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# Browser tests

## Context and Problem Statement

The components of the web app and its libraries need unit tests. An emulated
browser such as jsdom can hide bugs, and a library has no build that Angular's
test tools could use. How are they tested?

## Considered Options

* Angular's unit-test builder in a real browser
* Analog with jsdom: rejected, it emulates the browser and builds the tests in a
  second way.
* Playwright component tests: rejected, they have no documented support for
  Angular.
* Storybook: rejected, it tests only what has a story.

## Decision Outcome

Chosen option: "Angular's unit-test builder in a real browser", because the app
and the libraries are then tested in the same way, against real browser
behaviour.

* **Browser.** Unit tests of web code run in Chromium.
* **Libraries.** A web library gets a `test` target with its first spec, because
  the builder fails when there are none. The builder needs a build target, so
  the library also gets `test-build`, which exists only for the tests.
* **One tool.** No other test tool is added for web libraries.

### Consequences

* Good, because an emulated browser cannot hide a bug.
* Good, because a library is tested without the app.
* Bad, because Chromium has to be installed wherever the tests run.
* Bad, because the targets are added by hand with the first spec.
