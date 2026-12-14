---
status: accepted
date: 2026-12-14
decision-makers: Tomasz Najbar
---

# TDD with a human approval gate

## Context and Problem Statement

The project practices spec-driven development and TDD, and an AI agent writes
much of the code. An agent that writes a test and its code together can make
both wrong in the same way, and every line built for a wrong test inherits the
error.

## Decision Drivers

* A person sees each test fail for the right reason before any code exists.
* A person checks it, not a tool.
* Commits stay green.

## Considered Options

* No gate
* The agent judges its own test
* A hook that blocks code until a test fails
* The maintainer approves each failing test

## Decision Outcome

Chosen option: "The maintainer approves each failing test", because only a
person can judge whether a test fails for the right reason. These rules apply:

* **Two tasks.** Each behavioural change is a test task, then an
  implementation task. This starts with the first OpenSpec change, as
  `tasks.md` and the OpenSpec config do not exist yet.
* **The stop.** The agent writes the test, runs it, shows the verbatim failing
  output and stops. Code starts only after the maintainer approves. Silence is
  not approval, and no one else can approve for the maintainer.
* **Red.** A test that passes at once, or fails only on a compile or import
  error, is not red yet.
* **Exempt.** Refactors, configuration and documentation. A test that hardens
  behaviour which already exists is shown failing against a deliberate change
  to the code instead, and the change is then reverted.
* **One commit.** It carries the test and its code, so every commit stays
  green.
* **No hook.** The rule is written as prose and enforced by review.

### Consequences

* Good, because a wrong test is caught before code is built on it.
* Bad, because every behavioural change waits for a person.
* Bad, because the rule depends on the agent following it.

### Confirmation

By review. Once OpenSpec exists, `tasks.md` lists each test task before its
implementation task. The approval itself leaves no record in the repository.

## Pros and Cons of the Options

### No gate

* Good, because it is fast.
* Bad, because test and code can be wrong together.

### The agent judges its own test

* Good, because no one waits.
* Bad, because it has the same blind spot as its author.

### A hook that blocks code until a test fails

* Good, because it needs no discipline.
* Bad, because a hook cannot check that a test came first, failed on its
  assertion, or was not a refactor.

### The maintainer approves each failing test

* Good, because it catches a wrong test early.
* Bad, because it costs a person's time on every change.

## More Information

The gate will be written in the OpenSpec config when OpenSpec is set up. Until
then it is followed from the memory notes of the maintainer's agent.
