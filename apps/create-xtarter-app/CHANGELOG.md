# Changelog

## 1.17.4

### Patch Changes

- [#291](https://github.com/agustinusnathaniel/xtarter/pull/291) [`678fe02`](https://github.com/agustinusnathaniel/xtarter/commit/678fe02e6d72ef9e78697d5a8e007418e5d6b162) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `--json` printing the package manager's install output on stdout before the result, which broke scripts that parse it. Install output now goes to stderr, with and without `--json`.

- [#292](https://github.com/agustinusnathaniel/xtarter/pull/292) [`cf80d2b`](https://github.com/agustinusnathaniel/xtarter/commit/cf80d2b727f42e053dae2ff60b4a743c2e9de386) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `--json` without `--yes` printing prompts on stdout and waiting for answers. It now exits `1` before creating anything and names the missing options: project name, `--template`, `--pm`, and `--clean` or `--no-clean`. Git is initialized unless you pass `--no-git`.

- [#285](https://github.com/agustinusnathaniel/xtarter/pull/285) [`9c272e0`](https://github.com/agustinusnathaniel/xtarter/commit/9c272e0c2781147d74b940727b4e0fb586c05b11) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `--force` deleting an existing directory before the template download, so a wrong `--ref` or a network error left it empty or gone, including the current directory with `.`. Existing files are now replaced only after the download succeeds, and the directory itself is kept. Calling `scaffoldProject` directly on a non-empty directory now requires `force: true`.

- [#295](https://github.com/agustinusnathaniel/xtarter/pull/295) [`56392c2`](https://github.com/agustinusnathaniel/xtarter/commit/56392c2f167a239c406291f41fed5f373ac6f2f6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix prompts that get no answer, as in a Docker build or cron job, exiting `0` after doing nothing. If input ends before the answer, the command now exits `1` and says which flags skip the question. Answers piped in still work.

## 1.17.3

### Patch Changes

- [#238](https://github.com/agustinusnathaniel/xtarter/pull/238) [`a24836e`](https://github.com/agustinusnathaniel/xtarter/commit/a24836e6b83de9e9e3ac8b42637f22886e70ac39) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Update runtime dependencies to their latest releases, including `@clack/prompts` 1.8 and Effect 4.0.4.

- [#251](https://github.com/agustinusnathaniel/xtarter/pull/251) [`723b8b8`](https://github.com/agustinusnathaniel/xtarter/commit/723b8b893001df4b8e7ea855d7fcaa036624054f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove the `vite-hero` template. Its source repository is no longer public, so scaffolding it failed to download. `--template vite-hero` and `vp create @xtarter:vite-hero` now report an unknown template; pick `vite-chakra` or `vite-tailwind` instead. The `next-tailwind` template no longer lists Playwright, which it does not include.

## 1.17.2

### Patch Changes

- [#227](https://github.com/agustinusnathaniel/xtarter/pull/227) [`1eb20df`](https://github.com/agustinusnathaniel/xtarter/commit/1eb20df28ea89150bec8afe84c7f9376994ccf96) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Scaffolding no longer leaves a half-initialized `.git` behind when the initial
  commit fails. The repository directory is removed when scaffolding created it,
  and a pre-existing `.git` is never touched.

## 1.17.1

### Patch Changes

- [#199](https://github.com/agustinusnathaniel/xtarter/pull/199) [`1bc9c41`](https://github.com/agustinusnathaniel/xtarter/commit/1bc9c41ef5b9052e531f9056d83835cd87c57ad5) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Import the plain core entry so Effect stays out of the scaffold bundle

  `create-xtarter-app` now imports helpers from `@xtarterize/core/plain`, whose
  import graph never reaches `effect`. The published bundle is smaller and
  `effect` is no longer part of `inlinedDependencies`. Behavior is unchanged.

## 1.17.0

### Minor Changes

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`f01672f`](https://github.com/agustinusnathaniel/xtarter/commit/f01672f8669873c7b8edf0ed6c097301c92bfa81) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Clean up failed scaffolds and trim the programmatic entry point
  - A failed scaffold now removes the project directory it created, so a partial download, install, or git setup no longer leaves an empty or half-written directory behind.
  - `prepareProjectDir` no longer creates the directory; `scaffoldProject` owns creation and cleanup.
  - Removed the `CliOptions` type export from the package entry and dropped the unused `SUPPORTED_PACKAGE_MANAGERS` catalog plus the `getInstallCommand`/`getDevCommand` helpers.

### Patch Changes

- [#198](https://github.com/agustinusnathaniel/xtarter/pull/198) [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Validate inputs before touching the target directory and report git failures truthfully
  - Template and package manager values are validated before `--force` can remove an existing directory, so an invalid invocation never deletes anything.
  - A failed git initialization logs a warning and reports `gitInitialized: false` in `--json` output instead of discarding an otherwise successful scaffold.
  - The exported `initializeGit` now resolves `false` on git failure instead of rejecting, so programmatic callers branch on the returned boolean.
  - `--json` output reports the real scaffold result values.

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`8e0518f`](https://github.com/agustinusnathaniel/xtarter/commit/8e0518fcfe91f1b82e0fa84a32ad3985a739e7c0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Trim repeated task and CLI plumbing without changing generated output
  - The skill catalog groups entries behind `skillsFor`/`alwaysSkills`; the expanded catalog, entry order, sources, and conditions are unchanged.
  - `readPackageJson` is imported from core directly instead of a pass-through wrapper, and the skills task uses one static `node:fs/promises` import.
  - CLI commands report outcomes through `CommandSession.reportOutcome`, and interactive `add` executes its confirmed selection through `session.apply`; messages, exit codes, backups, and manifests are unchanged.
  - `create-xtarter-app` inlines its JSON result formatting, and merged diffs use core's `isJsonFile` predicate.

## 1.16.1

### Patch Changes

- [#188](https://github.com/agustinusnathaniel/xtarter/pull/188) [`832c273`](https://github.com/agustinusnathaniel/xtarter/commit/832c2733f91d0c59d81952cbd8e3690a17b3f9b4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Disable production JavaScript source maps to reduce published package size.

## 1.16.0

### Minor Changes

- [#185](https://github.com/agustinusnathaniel/xtarter/pull/185) [`1902457`](https://github.com/agustinusnathaniel/xtarter/commit/19024572866fa04acb6aa88a3eca84f282366320) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix the primary scaffold flow under citty 0.2: `create-xtarter-app my-app` no longer fails with "Unknown command". Unmatched positionals are project names again; the `preview` subcommand dispatches only when invoked, and it no longer falls through into the scaffold flow after printing. Help output keeps `preview` discoverable.

  Flag cleanup: `--git` and `--color` are now declared booleans (default on) with `--no-git`/`--no-color` negations shown in `--help`, matching what the docs advertise. Invalid invocations (unknown command or option) exit `1` with a suggested correction instead of being silently ignored.

## 1.15.2

### Patch Changes

- [#177](https://github.com/agustinusnathaniel/xtarter/pull/177) [`bc5552e`](https://github.com/agustinusnathaniel/xtarter/commit/bc5552e0c9273b4eba6cab95b1f19f059dcb609a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Enforce file and function size limits via Biome and Oxlint

  Adds 500-line file and 60-line function limits to generated configs. Biome uses skipBlankLines (skipComments unsupported in 2.5.9) while Oxlint uses both skipBlankLines and skipComments. Test files disable function limit. Refactors core apply pipeline, task factories, and CLI commands to comply with new limits.

## 1.15.1

### Patch Changes

- [#80](https://github.com/agustinusnathaniel/xtarter/pull/80) [`d4dd84b`](https://github.com/agustinusnathaniel/xtarter/commit/d4dd84bbe12732d441e56b261ccff9a381eb2e86) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - ci: optimize pipeline

## 1.15.0

### Minor Changes

- [#69](https://github.com/agustinusnathaniel/xtarter/pull/69) [`7ce1d7e`](https://github.com/agustinusnathaniel/xtarter/commit/7ce1d7e6b54424afaa49579ef3bf27106b77af2b) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add --quiet, --json, and --no-color flags
  - `--quiet` suppresses banners, spinners, and decorative output
  - `--json` outputs scaffold result as structured JSON
  - `--no-color` disables colorized output

  feat: improve --yes flag behavior
  - `--yes` now defaults to next-chakra template when -t is omitted

  feat: migrate to citty built-in help and version handling
  - Removes hand-rolled HELP_TEXT constant in favor of citty auto-generation

## 1.14.2

### Patch Changes

- [#67](https://github.com/agustinusnathaniel/xtarter/pull/67) [`20cceb2`](https://github.com/agustinusnathaniel/xtarter/commit/20cceb2e9846ab0e9402da4c1e69738961796a35) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: align engines.node to >=24 for clear error messaging

## 1.14.1

### Patch Changes

- [`c637a36`](https://github.com/agustinusnathaniel/xtarter/commit/c637a3686e1c32e5a0cb658c2030201dcb5c32b1) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Edge-case fixes for project scaffolding:
  - Windows-compatible path handling (use `basename()` instead of `split('/')`)
  - Fixed pnpm overrides crash with type-check before `.includes()` call
  - Async `readdir` from `fs/promises` replaces sync `readdirSync`
  - Improved project name sanitization (collapse consecutive hyphens, trim leading/trailing)
  - Handle explicit `false` values from CLI flags in prompt functions
  - Runtime validation of `packageManager` in `installDependencies`
  - Removed dead code referencing already-deleted `.github` directory

## 1.14.0

### Minor Changes

- [#56](https://github.com/agustinusnathaniel/xtarter/pull/56) [`e973326`](https://github.com/agustinusnathaniel/xtarter/commit/e973326f9dd96e9a3e9f483fd35c5d177d0858ac) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add --force, --ref flags, cwd scaffold, better --yes behavior, and error recovery
  - New `--force` / `-f` flag overwrites existing directories
  - New `--ref` flag pins template version to a git ref
  - `create-xtarter-app .` scaffolds into current directory
  - `--yes` no longer overrides explicit flags like `--pm bun`
  - Partial scaffold failures clean up created directories
  - Banner alignment fixed (was off by 2-4 chars per line)

## 1.13.6

### Patch Changes

- [`e65b98c`](https://github.com/agustinusnathaniel/xtarter/commit/e65b98c57b3a640365d867befb0e551769841b70) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove redundant default values from biome.json and .oxfmtrc.json templates (formatter.enabled, linter.enabled, semicolons, trailingComma, etc.)

  Add type-safe config interfaces: generated Configuration type from @biomejs/biome schema, upstream OxlintConfig/OxlintEnv types, and local OxfmtConfig type

  Switch commitlint.config.ts output from JSDoc @type to import type { UserConfig }

## 1.13.5

## 1.13.4

## 1.13.3

### Patch Changes

- [`4c70cbb`](https://github.com/agustinusnathaniel/xtarter/commit/4c70cbbf37687beb6ea6b139d04a430a5870f3e7) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - update template description

## 1.13.2

### Patch Changes

- [`746caae`](https://github.com/agustinusnathaniel/xtarter/commit/746caae9d39aa967318639418b90a684170b8047) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: read version from package.json via ^ alias instead of hardcoding

## 1.13.1

## 1.13.0

## 1.12.0

### Minor Changes

- [`cff22ee`](https://github.com/agustinusnathaniel/xtarter/commit/cff22ee02d29c62888647e6000c919215a4a7195) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add multi-layer shebang enforcement for CLI binaries
  fix: add missing node shebang to create-xtarter-app CLI entry
  chore: add all-contributors setup

## 1.11.0

### Minor Changes

- [`23ccade`](https://github.com/agustinusnathaniel/xtarter/commit/23ccadee1814ce6798fba4d43b09ac6a2b42bb02) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add colored tag utility and per-task spinner animation to CLI
  fix: add workspace flag to pnpm dependency installs in monorepo roots
  chore: bump build target from node18 to node20, add engines.node >=24 to packages

## 1.10.0

## 1.9.0

## 1.2.1

### Patch Changes

- [`b2d0b5a`](https://github.com/agustinusnathaniel/xtarter/commit/b2d0b5a35f0b79e277bf736888e5cb0b09e1409c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: migrate to use @xtarterize/core CLI utilities and citty subcommands; remove direct consola dependency

## 1.2.0

### Minor Changes

- [#21](https://github.com/agustinusnathaniel/xtarter/pull/21) [`b2bf637`](https://github.com/agustinusnathaniel/xtarter/commit/b2bf637f0625c1d3e350d6823ac424f80f6a7f9f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Migrate into xtarterize monorepo: adopt changesets for versioning, biome for formatting, and pnpm workspace catalog for dependencies. Drop ultracite and commit-and-tag-version.

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## 1.1.0 (2026-03-31)

### Features

- add tests, --yes flag, error recovery, and template preview ([61ce7c5](https://github.com/agustinusnathaniel/create-xtarter-app/commit/61ce7c5a7f0d73517fa58fd6f907d0158e03f6fa))

### Bug Fixes

- resolve all pnpm fix issues ([f7eeaa8](https://github.com/agustinusnathaniel/create-xtarter-app/commit/f7eeaa85918516d57add132875fe43ac8ba6ac7f))
- type check ([d298a2d](https://github.com/agustinusnathaniel/create-xtarter-app/commit/d298a2d0fc0dca9aec791c6158dffe57a81a8b31))

## [1.0.2](https://github.com/agustinusnathaniel/create-xtarter-app/compare/v1.0.1...v1.0.2) (2026-03-31)

## [1.0.1](https://github.com/agustinusnathaniel/create-xtarter-app/compare/v1.0.0...v1.0.1) (2026-03-30)

## 1.0.0 (2026-03-30)

### Features

- add tests, --yes flag, error recovery, and template preview ([61ce7c5](https://github.com/agustinusnathaniel/create-xtarter-app/commit/61ce7c5a7f0d73517fa58fd6f907d0158e03f6fa))

### Bug Fixes

- resolve all pnpm fix issues ([f7eeaa8](https://github.com/agustinusnathaniel/create-xtarter-app/commit/f7eeaa85918516d57add132875fe43ac8ba6ac7f))
