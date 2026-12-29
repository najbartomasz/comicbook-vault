---
status: accepted
date: 2026-12-29
decision-makers: Tomasz Najbar
---

# TDD approval gate

## Context and Problem Statement

An AI agent writes much of the code. When it writes a test and its code
together, both can be wrong in the same way. Who checks that a test is right
before code is built on it?

## Considered Options

* The maintainer approves each failing test
* The agent judges its own test: rejected, it has the same blind spot as the
  author of the test.
* A hook that blocks code until a test fails: rejected, it cannot tell whether
  the test fails for the right reason.
* No gate: rejected, a wrong test is found late or never.

## Decision Outcome

Chosen option: "The maintainer approves each failing test", because only a
person can judge whether a test fails for the right reason.

* **Order.** Each behavioural change is a test task, then an implementation
  task.
* **The stop.** The agent shows the failing output word for word and stops. Code
  starts only after the maintainer approves. Silence is not approval.
* **Red.** A test that passes at once, or fails only on a compile or import
  error, is not red yet.
* **Exempt.** Refactors, configuration and documentation. A test for behaviour
  that already exists is shown failing against a deliberate change to the code,
  which is then reverted.
* **One commit.** It carries the test and its code, so every commit is green.

### Consequences

* Good, because a wrong test is caught before code is built on it.
* Bad, because every behavioural change waits for a person.
* Bad, because nothing but review enforces the rule, and the approval leaves no
  trace in the repository.
