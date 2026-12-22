# ADR-048: CLI Journeys Run on Vitest

**Status:** Accepted
**Date:** 2026-12-23

## Context

Every test passed while `xtarterize init` broke lint and type checking in a new Vite app. The suites stub dependency installs and run the source or the local build, so none of them saw what a user gets. The CLIs need end-to-end tests. The e2e framework (e2e.com) already covers another web project by the same maintainer, so it was the first candidate.

## Decision

- End-to-end tests run on the test runner the repository already has, in their own project, and are left out of the default test command because they need the network.
- They install the packed CLIs outside the workspace and run them on projects created with the current version of the upstream scaffolder, not on fixtures.
- New coverage of what a command writes, installs, prints, or asks goes there. Unit tests stay for logic with many cases, such as merging, detection, and ranking.

## Rationale

- The e2e framework drives browsers, phones, and desktop apps. It has no terminal engine, and its locators, agent steps, and replay cache all depend on an engine. The same five journeys ran in both runners with only the import changed, and gave the same results.
- Fixtures age. Both failures came from upstream changes, a new default config file and a new major version, that a fixture would have hidden.

## Consequences

- A journey can fail when an upstream release breaks users, without any change here. Read such a failure as a bug report rather than as flakiness.
- The journeys install the published shared config package, so a change to it is covered only after its release.

## Alternatives

- **The e2e framework with a terminal engine of our own.** Rejected: a second runner and an engine to maintain, for no extra coverage. Reconsider it if the framework ships a terminal engine. It still fits the documentation site.
- **Replace the unit tests.** Rejected: they cover many cases in seconds, which journeys cannot.
