# @xtarterize/tasks

## 2.3.2

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@2.3.2
  - @xtarterize/patchers@2.3.2

## 2.3.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@2.3.1
  - @xtarterize/patchers@2.3.1

## 2.3.0

### Patch Changes

- [#264](https://github.com/agustinusnathaniel/xtarter/pull/264) [`f18ea61`](https://github.com/agustinusnathaniel/xtarter/commit/f18ea613a877807c2369d315038770682885dd96) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `agent/skills-install` failing with "Invalid package manager specification in package.json (pnpm@>=11); expected a semver version" when `pnpm` is a Corepack shim. Corepack rejects the range-only `devEngines.packageManager` that `quality/package-engines` writes, so the skills CLI now runs with `COREPACK_ENABLE_PROJECT_SPEC=0`. `ProcessRunner.run` accepts an `env` option for this.
- Updated dependencies [[`901e41d`](https://github.com/agustinusnathaniel/xtarter/commit/901e41df09225a9a1372dae7909ac038060fb9f4), [`f18ea61`](https://github.com/agustinusnathaniel/xtarter/commit/f18ea613a877807c2369d315038770682885dd96), [`901e41d`](https://github.com/agustinusnathaniel/xtarter/commit/901e41df09225a9a1372dae7909ac038060fb9f4)]:
  - @xtarter/config@0.2.0
  - @xtarterize/core@2.3.0
  - @xtarterize/patchers@2.3.0

## 2.2.0

### Patch Changes

- Updated dependencies [[`33f4178`](https://github.com/agustinusnathaniel/xtarter/commit/33f41789f50a131d87363398b93297ce78a294d8)]:
  - @xtarter/config@0.1.0
  - @xtarterize/core@2.2.0
  - @xtarterize/patchers@2.2.0

## 2.1.0

### Patch Changes

- [#235](https://github.com/agustinusnathaniel/xtarter/pull/235) [`c3ab7c2`](https://github.com/agustinusnathaniel/xtarter/commit/c3ab7c25b29bba50db3e5dd6d4e0a9f26497812d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Add the new `emilkowalski/skills` entries to the skills catalog: `animation-vocabulary` and `break-ui` for web UI projects, and `mobile-native` for browser-runtime projects. Skills that only run on explicit request (`pick-ui-library`, `prototype`, `review-animations`) and `write-swift` (Swift toolchain is not a detected signal) stay out of the catalog.

- [#239](https://github.com/agustinusnathaniel/xtarter/pull/239) [`4621516`](https://github.com/agustinusnathaniel/xtarter/commit/46215167d695513cb903d8f8eeb3ec7bef4821f1) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Add `agustinusnathaniel/skills` engineering skills to the skills catalog, each selected by a detected signal: `hydration-safe-state` for server-rendered frameworks, `url-state` for routed web apps, `client-trust-boundary` for browser code using a backend-as-a-service or auth client, `admin-panel-engineering` for admin UI libraries, `webhook-integration` for payment and webhook SDKs, `calculation-correctness` for money, decimal, and time zone libraries, `bulk-import-engineering` for CSV, spreadsheet, and IndexedDB libraries, `github-actions-authoring` for GitHub repositories, `release-notes` for release tooling, and `mobile-app-shell` for Expo and React Native. Task-only skills and the user-invoked `codebase-dossier` stay out of automatic selection.
- Updated dependencies [[`7f6dfea`](https://github.com/agustinusnathaniel/xtarter/commit/7f6dfea9f3b11d9bddfe99b38b538854a6df06ea), [`ff6c07b`](https://github.com/agustinusnathaniel/xtarter/commit/ff6c07b69ca07018db3b96faa87acac8049ef83b)]:
  - @xtarterize/core@2.1.0
  - @xtarterize/patchers@2.1.0

## 2.0.4

### Patch Changes

- [#224](https://github.com/agustinusnathaniel/xtarter/pull/224) [`9ced66a`](https://github.com/agustinusnathaniel/xtarter/commit/9ced66ab478fececa13428153cd4436919c1edf9) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Install dependencies once in generated pnpm CI

  `pnpm/setup` already runs `pnpm install`, so generated CI, release, and
  auto-update workflows installed dependencies twice for pnpm projects. There is
  now a single install, and the setup action moves to `v3`.

  Generated pnpm CI also fails when a project has no `pnpm-lock.yaml`, instead of
  resolving from the registry and writing one on the fly.

  Re-run `sync` to update an existing project.
- Updated dependencies []:
  - @xtarterize/core@2.0.4
  - @xtarterize/patchers@2.0.4

## 2.0.3

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@2.0.3
  - @xtarterize/patchers@2.0.3

## 2.0.2

### Patch Changes

- [#213](https://github.com/agustinusnathaniel/xtarter/pull/213) [`5304a97`](https://github.com/agustinusnathaniel/xtarter/commit/5304a97dfea81fca852011d47aa8ecc0309d530f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Generate workflows with pnpm/setup@v2

  Newly applied CI and release workflows now install pnpm with `pnpm/setup@v2`
  instead of `v1`. Existing projects pick up the bump on the shared setup step
  when re-running `apply`; workflow behavior is otherwise unchanged.

- [#213](https://github.com/agustinusnathaniel/xtarter/pull/213) [`5304a97`](https://github.com/agustinusnathaniel/xtarter/commit/5304a97dfea81fca852011d47aa8ecc0309d530f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Enforce function line limits in scaffolded test files

  The generated `biome.json` no longer disables
  `complexity/noExcessiveLinesPerFunction` for test globs, so `*.test.*` and
  `*.spec.*` files in newly conformed projects follow the same 60-line function
  limit as source. Split long `describe` callbacks into sequential same-name
  blocks or hoist shared fixtures to module scope if `check` flags existing
  specs.
- Updated dependencies []:
  - @xtarterize/core@2.0.2
  - @xtarterize/patchers@2.0.2

## 2.0.1

### Patch Changes

- [#202](https://github.com/agustinusnathaniel/xtarter/pull/202) [`ad4781e`](https://github.com/agustinusnathaniel/xtarter/commit/ad4781e2154dcab523e8806b316021f22b5a9e9a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Restore task search recall for related words

  `query` and `init --compose` find tasks from related phrasings again: `typing`
  reaches strict TypeScript, `updates` the dependency updater, and `code` the VS
  Code task. Multi-word queries like `auto update` rank the exact phrase first.

  A 33-query check went from 83 results (0.580 mean top-1 relevance) to 168
  (0.834), near the 191 and 0.783 before 2.0.0. Alias hits are discounted; direct
  hits win. See ADR 039. Patch: no command, dependency, or config change.
- Updated dependencies [[`ad4781e`](https://github.com/agustinusnathaniel/xtarter/commit/ad4781e2154dcab523e8806b316021f22b5a9e9a)]:
  - @xtarterize/core@2.0.1
  - @xtarterize/patchers@2.0.1

## 2.0.0

### Patch Changes

- [#199](https://github.com/agustinusnathaniel/xtarter/pull/199) [`1bc9c41`](https://github.com/agustinusnathaniel/xtarter/commit/1bc9c41ef5b9052e531f9056d83835cd87c57ad5) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Re-adopt Effect as the CLI orchestration layer

  Internal architecture change recorded in ADR 036. `@xtarterize/core` and
  `@xtarterize/tasks` now return `Effect` values, and the `xtarterize` CLI runs
  each command program through a single Effect runtime edge.
  - Failures use typed tagged errors (`TaskError`, `DepsInstallError`,
    `ProcessError`, `BackupError`, `FileSystemError`) with the same message text
    as before.
  - Effectful edges are services: `ProcessRunner`, `DepsInstaller`, and the
    app-level `Prompter`.
  - The task contract is Effect-only; synchronous and Promise-returning spec
    functions are normalized at the `defineTask` seam.
  - `effect` is pinned to `4.0.0-rc.113` and bundled into the CLI, so published
    `dependencies` no longer include it.
  - Observable CLI behavior and generated files are unchanged.

- [#199](https://github.com/agustinusnathaniel/xtarter/pull/199) [`a9301da`](https://github.com/agustinusnathaniel/xtarter/commit/a9301da8eeaba1b58adb6971917b1e91cd712442) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Run the skills install through the project's package manager

  `agent/skills-install` now selects the dlx executor that matches the detected
  package manager: `pnpm dlx`, `yarn dlx` for Yarn Berry projects, and `bunx`,
  while npm keeps `npx --yes`. npm 11 rejects `npx` when
  `devEngines.packageManager` names another package manager (EBADDEVENGINES), and
  `quality/package-engines` writes that field during `init`, so pnpm, Yarn Berry,
  and bun projects no longer fail the skills task. Yarn classic has no `dlx`
  command and keeps the `npx` fallback as the best available behavior.
- Updated dependencies [[`1bc9c41`](https://github.com/agustinusnathaniel/xtarter/commit/1bc9c41ef5b9052e531f9056d83835cd87c57ad5), [`fac0f63`](https://github.com/agustinusnathaniel/xtarter/commit/fac0f63c0f3afb78f8f515b81c589d85531f4240), [`6eac520`](https://github.com/agustinusnathaniel/xtarter/commit/6eac52055fa601a3c1092e372195138cb93c1582), [`d3b94ae`](https://github.com/agustinusnathaniel/xtarter/commit/d3b94ae7201278ba705f508e291e69f9f0a0f14c)]:
  - @xtarterize/core@2.0.0
  - @xtarterize/patchers@2.0.0

## 1.25.2

### Patch Changes

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`4bcf794`](https://github.com/agustinusnathaniel/xtarter/commit/4bcf7941d140cd7f5cdc60d8e1ba063b3393f57a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Preserve existing `pnpm-workspace.yaml` content in the workspace task

  The `workspace/pnpm-workspace` task now patches an existing `packages:` list
  in place instead of replacing the file with a fixed template. Only missing
  `apps/*` and `packages/*` entries are inserted; comments, `catalog:`,
  `overrides:`, `onlyBuiltDependencies`, extra keys, ordering, indentation,
  quote style, and line endings are preserved. Files without a `packages:` key
  are left untouched, so a settings-only `pnpm-workspace.yaml` never gains
  workspace globs. Layouts that cannot be edited safely, such as a flow-style
  `packages:` list missing a glob, are reported as conflicts rather than
  rewritten.

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`8e0518f`](https://github.com/agustinusnathaniel/xtarter/commit/8e0518fcfe91f1b82e0fa84a32ad3985a739e7c0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Trim repeated task and CLI plumbing without changing generated output
  - The skill catalog groups entries behind `skillsFor`/`alwaysSkills`; the expanded catalog, entry order, sources, and conditions are unchanged.
  - `readPackageJson` is imported from core directly instead of a pass-through wrapper, and the skills task uses one static `node:fs/promises` import.
  - CLI commands report outcomes through `CommandSession.reportOutcome`, and interactive `add` executes its confirmed selection through `session.apply`; messages, exit codes, backups, and manifests are unchanged.
  - `create-xtarter-app` inlines its JSON result formatting, and merged diffs use core's `isJsonFile` predicate.

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`affac6f`](https://github.com/agustinusnathaniel/xtarter/commit/affac6fd8a3d9a6dcbd88b04786ed6a94dfb9f95) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove dead exports and unused internal APIs from the maintained packages
  - Removed the `applyTasks` wrapper from core, so callers compose `planTasks` and `executePlan` directly, and consolidated the duplicate CLI invocation guard into `createInvocationGuard`.
  - Removed the YAML patcher (`mergeYaml`/`parseYaml`) and the filesystem `injectVitePlugin`; `injectVitePluginIntoCode` is the single in-memory entry point.
  - Dropped the unused `js-yaml` dependencies from the patchers package and the bundled CLI, so the `xtarterize` binary no longer inlines them.
  - CLI behavior and generated configurations are unchanged.

- [#198](https://github.com/agustinusnathaniel/xtarter/pull/198) [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix script equivalence, Turbo detection, and patcher exports
  - `turborepo run` is no longer treated as equivalent to `turbo run`; composite equivalence requires an extractable task list.
  - Non-string script values in `package.json` are ignored instead of being coerced.
  - Turbo detection checks both `dependencies` and `devDependencies`, and `check:turbo` recognizes renamed `typecheck`/`test` scripts through tool mapping.
  - `@xtarterize/patchers` drops the unused `beforeCode` field and the `InjectVitePluginOptions`/`InjectVitePluginResult` type exports from its entry point.
- Updated dependencies [[`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0), [`86c87c2`](https://github.com/agustinusnathaniel/xtarter/commit/86c87c28d4e6dd86bc99e0bd467996ed7dfa9126), [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0), [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0), [`0e15177`](https://github.com/agustinusnathaniel/xtarter/commit/0e151773c3e90f2b1106e72870c07a3a3d2b5596), [`affac6f`](https://github.com/agustinusnathaniel/xtarter/commit/affac6fd8a3d9a6dcbd88b04786ed6a94dfb9f95), [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0)]:
  - @xtarterize/core@1.25.2
  - @xtarterize/patchers@1.25.2

## 1.25.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.25.1
  - @xtarterize/patchers@1.25.1

## 1.25.0

### Patch Changes

- [#187](https://github.com/agustinusnathaniel/xtarter/pull/187) [`eb190d0`](https://github.com/agustinusnathaniel/xtarter/commit/eb190d0ff69c9d1ae9d6ab23eb22d7836dbad10e) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix stale entries in the skill catalog (`packages/tasks/src/agent/catalog.ts`) so `xtarterize` scaffolds install skills that actually exist upstream:
  - `expo/skills`: replace 5 renamed skills (`expo-cicd-workflows` → `eas-workflows`, `expo-deployment` → `eas-app-stores`, `building-native-ui` → `expo-native-ui`, `native-data-fetching` → `expo-data-fetching`, `upgrading-expo` → `expo-upgrade`) and drop `expo-tailwind-setup`, which has no upstream equivalent.
  - Add `expo-overview` (gated on an `expo` bundler/dependency, per upstream guidance that bare React Native is not Expo work), `expo-router`, and `eas-update` for Expo projects.
  - `mattpocock/skills`: `writing-great-skills` → `writing-for-agents` (old skill removed upstream).
  - `better-auth/skills`: `create-auth-skill` → `create-auth` (matches upstream `SKILL.md` frontmatter name).
  - `shadcn/ui` source → `shadcn-ui/ui` (repo renamed upstream).
- Updated dependencies [[`1902457`](https://github.com/agustinusnathaniel/xtarter/commit/19024572866fa04acb6aa88a3eca84f282366320)]:
  - @xtarterize/core@1.25.0
  - @xtarterize/patchers@1.25.0

## 1.24.0

### Minor Changes

- [#177](https://github.com/agustinusnathaniel/xtarter/pull/177) [`bc5552e`](https://github.com/agustinusnathaniel/xtarter/commit/bc5552e0c9273b4eba6cab95b1f19f059dcb609a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Enforce file and function size limits via Biome and Oxlint

  Adds 500-line file and 60-line function limits to generated configs. Biome uses skipBlankLines (skipComments unsupported in 2.5.9) while Oxlint uses both skipBlankLines and skipComments. Test files disable function limit. Refactors core apply pipeline, task factories, and CLI commands to comply with new limits.

### Patch Changes

- Updated dependencies [[`bc5552e`](https://github.com/agustinusnathaniel/xtarter/commit/bc5552e0c9273b4eba6cab95b1f19f059dcb609a)]:
  - @xtarterize/core@1.24.0
  - @xtarterize/patchers@1.24.0

## 1.23.4

### Patch Changes

- [#172](https://github.com/agustinusnathaniel/xtarter/pull/172) [`654b8b9`](https://github.com/agustinusnathaniel/xtarter/commit/654b8b921210bb6877820a91a290e9aa8f765e3d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - perf(add): check task statuses concurrently via resolveTaskStatuses

- [#172](https://github.com/agustinusnathaniel/xtarter/pull/172) [`654b8b9`](https://github.com/agustinusnathaniel/xtarter/commit/654b8b921210bb6877820a91a290e9aa8f765e3d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: keep init --compose output from polluting JSON stdout when --format json is used
- Updated dependencies [[`654b8b9`](https://github.com/agustinusnathaniel/xtarter/commit/654b8b921210bb6877820a91a290e9aa8f765e3d), [`654b8b9`](https://github.com/agustinusnathaniel/xtarter/commit/654b8b921210bb6877820a91a290e9aa8f765e3d), [`00e8cb7`](https://github.com/agustinusnathaniel/xtarter/commit/00e8cb74669d36676f4817880fd5d4147bb27dd0), [`2711817`](https://github.com/agustinusnathaniel/xtarter/commit/2711817726266870609d82f67ab0aa03c9540029)]:
  - @xtarterize/core@1.23.4
  - @xtarterize/patchers@1.23.4

## 1.23.3

### Patch Changes

- Updated dependencies [[`e73935a`](https://github.com/agustinusnathaniel/xtarter/commit/e73935a6f2122f066636b198fa0ca2cd83de52e5), [`97ecb71`](https://github.com/agustinusnathaniel/xtarter/commit/97ecb71201ad3a428244c444c107c30a826d3a5c)]:
  - @xtarterize/core@1.23.3
  - @xtarterize/patchers@1.23.3

## 1.23.2

### Patch Changes

- Updated dependencies [[`f5e69c8`](https://github.com/agustinusnathaniel/xtarter/commit/f5e69c8702aac807b8356e50650f7f9afa45cd8c)]:
  - @xtarterize/core@1.23.2
  - @xtarterize/patchers@1.23.2

## 1.23.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.23.1
  - @xtarterize/patchers@1.23.1

## 1.23.0

### Patch Changes

- [#153](https://github.com/agustinusnathaniel/xtarter/pull/153) [`3ff2606`](https://github.com/agustinusnathaniel/xtarter/commit/3ff2606b4658040193cbdf1355d5c818cc97102d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - quality/package-engines now derives the devEngines Node floor from the project's detected Node version (.nvmrc, engines.node, or CLI default) instead of hardcoding >=24, keeping devEngines consistent with the Node version installed by generated CI workflows.
- Updated dependencies []:
  - @xtarterize/core@1.23.0
  - @xtarterize/patchers@1.23.0

## 1.22.0

### Patch Changes

- Updated dependencies [[`72c068a`](https://github.com/agustinusnathaniel/xtarter/commit/72c068a48729781f7558a1891b2eb55de65c4cea)]:
  - @xtarterize/core@1.22.0
  - @xtarterize/patchers@1.22.0

## 1.21.0

### Patch Changes

- Updated dependencies [[`6ad927c`](https://github.com/agustinusnathaniel/xtarter/commit/6ad927c020e52ede8e4204f7b2deda815faa81d9)]:
  - @xtarterize/core@1.21.0
  - @xtarterize/patchers@1.21.0

## 1.20.1

### Patch Changes

- Updated dependencies [[`ab54037`](https://github.com/agustinusnathaniel/xtarter/commit/ab54037fbb97c4b86db63da0ef557bd01ce87e40)]:
  - @xtarterize/core@1.20.1
  - @xtarterize/patchers@1.20.1

## 1.20.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.20.0
  - @xtarterize/patchers@1.20.0

## 1.19.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.19.0
  - @xtarterize/patchers@1.19.0

## 1.18.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.18.0
  - @xtarterize/patchers@1.18.0

## 1.17.3

### Patch Changes

- [#110](https://github.com/agustinusnathaniel/xtarter/pull/110) [`85cd35c`](https://github.com/agustinusnathaniel/xtarter/commit/85cd35c7b5102087bf25ace198061abce191f18c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - perf: faster dependency installation when running `xtarterize sync` or `xtarterize add`

  Dependencies are now installed in batches instead of one at a time,
  significantly reducing the number of package manager calls during
  task application.

- Updated dependencies [[`85cd35c`](https://github.com/agustinusnathaniel/xtarter/commit/85cd35c7b5102087bf25ace198061abce191f18c)]:
  - @xtarterize/core@1.17.3
  - @xtarterize/patchers@1.17.3

## 1.17.2

### Patch Changes

- [#104](https://github.com/agustinusnathaniel/xtarter/pull/104) [`0f8e694`](https://github.com/agustinusnathaniel/xtarter/commit/0f8e69444bf6f6623fd2401082c40ca5af6fa8f6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Extract shared helper functions (createSetupSteps, getCompilerOptions, computePackageJsonChanges, computeFileDiffs, resolveProjectLintConfig) to eliminate factory workflow duplication. Simplify create-xtarter-app CLI with reusable helpers. Deduplicate isRecord/isStringRecord type guards. Simplify bundler detection in core.

- Updated dependencies [[`0f8e694`](https://github.com/agustinusnathaniel/xtarter/commit/0f8e69444bf6f6623fd2401082c40ca5af6fa8f6)]:
  - @xtarterize/core@1.17.2
  - @xtarterize/patchers@1.17.2

## 1.17.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.17.1
  - @xtarterize/patchers@1.17.1

## 1.17.0

### Minor Changes

- [#88](https://github.com/agustinusnathaniel/xtarter/pull/88) [`b916204`](https://github.com/agustinusnathaniel/xtarter/commit/b916204b790fa85e2e7919be24df960d05439f30) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: enhance TypeScript strict config, add new tasks, extend git hooks, improve VSCode settings
  - ts/strict: now manages noUnusedLocals, noUnusedParameters, verbatimModuleSyntax alongside strict
  - quality/package-engines: add devEngines field to package.json
  - workspace/pnpm-workspace: generate pnpm-workspace.yaml for pnpm projects
  - release/versionrc: generate .versionrc.json for changelog section customization
  - release/git-hooks: add prepare-commit-msg hook for commitizen/czg integration
  - editor/vscode: enhance settings.json with TanStack Router and TypeScript configs

### Patch Changes

- [#84](https://github.com/agustinusnathaniel/xtarter/pull/84) [`52b0735`](https://github.com/agustinusnathaniel/xtarter/commit/52b07351865c8d080d1e2b6e9e07a745c9394c60) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - New `mergeYaml` / `parseYaml` public exports in `@xtarterize/patchers` for YAML config merging. Plugin specifier validation to prevent arbitrary code execution from malicious `.xtarterizerc` entries. `installDependency` now throws on failure instead of silently logging warnings.

- Updated dependencies [[`52b0735`](https://github.com/agustinusnathaniel/xtarter/commit/52b07351865c8d080d1e2b6e9e07a745c9394c60)]:
  - @xtarterize/core@1.17.0
  - @xtarterize/patchers@1.17.0

## 1.16.4

### Patch Changes

- Updated dependencies [[`f90c7b4`](https://github.com/agustinusnathaniel/xtarter/commit/f90c7b437a2cb0fd510f16e749495e163ff48361)]:
  - @xtarterize/core@1.16.4
  - @xtarterize/patchers@1.16.4

## 1.16.3

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.16.3
  - @xtarterize/patchers@1.16.3

## 1.16.2

### Patch Changes

- [#78](https://github.com/agustinusnathaniel/xtarter/pull/78) [`f5c701b`](https://github.com/agustinusnathaniel/xtarter/commit/f5c701bd4d29a33b9f168e71334b950183ea034a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix task status resolution not to abort on first failure; surface check/dryRun errors in ApplyResult; fix Node engine version range parsing in doctor

- Updated dependencies [[`f5c701b`](https://github.com/agustinusnathaniel/xtarter/commit/f5c701bd4d29a33b9f168e71334b950183ea034a)]:
  - @xtarterize/core@1.16.2
  - @xtarterize/patchers@1.16.2

## 1.16.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.16.1
  - @xtarterize/patchers@1.16.1

## 1.16.0

### Minor Changes

- [#75](https://github.com/agustinusnathaniel/xtarter/pull/75) [`be651f3`](https://github.com/agustinusnathaniel/xtarter/commit/be651f3aa5e6bac9098fc145fd0a3651f7b4fbbb) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add natural language task query engine with `query` command and `init --compose`

  New features:
  - `xtarterize query <query>` - search and discover tasks using natural language with a pure-algorithmic scoring engine
  - `xtarterize init --compose <query>` - compose a targeted task plan by ranking tasks by relevance
  - Task metadata enrichment: new optional `searchMeta` field on the Task interface with `tags`, `configTargets`, and `keywords` supports richer search results
  - All 26 built-in tasks now include search metadata
  - Query output redesigned with domain-bundle grouping, compact one-liners, and per-group actionable add commands
  - Scoring optimized: per-token best match across synonyms eliminates dilution from low-scoring expanded terms
  - Query command runs standalone without requiring project context (package.json)
  - Hyphenated queries ("agent-skills") match spaced terms ("agent skills") via hyphen normalization
  - Input validation hardening and edge case fixes

### Patch Changes

- Updated dependencies [[`be651f3`](https://github.com/agustinusnathaniel/xtarter/commit/be651f3aa5e6bac9098fc145fd0a3651f7b4fbbb)]:
  - @xtarterize/core@1.16.0
  - @xtarterize/patchers@1.16.0

## 1.15.2

### Patch Changes

- [#73](https://github.com/agustinusnathaniel/xtarter/pull/73) [`aec3c0a`](https://github.com/agustinusnathaniel/xtarter/commit/aec3c0a4d289c5984183d738d99727555b84c602) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Refactor task resolution with TaskScope system for monorepo-aware task filtering

  Introduces a `TaskScope` type (`'root' | 'package' | 'both'`) that each task can declare. When running in a monorepo:
  - **Root-scoped tasks** (CI/CD, release tooling, turbo, renovate, editor config, npmrc, gitignore, package scripts) are excluded when running inside a workspace package.
  - **Package-scoped tasks** (tsconfig path aliases, vite-plugin-checker, rollup-plugin-visualizer) are excluded when running from the monorepo root.
  - Tasks without explicit scope (or with `scope: 'both'`) are included everywhere, preserving backward compatibility.

  Also fixes runtime detection so Node.js projects using Vite for build orchestration are correctly identified as `runtime: 'node'` instead of `runtime: 'browser'`.

- Updated dependencies [[`aec3c0a`](https://github.com/agustinusnathaniel/xtarter/commit/aec3c0a4d289c5984183d738d99727555b84c602)]:
  - @xtarterize/core@1.15.2
  - @xtarterize/patchers@1.15.2

## 1.15.1

### Patch Changes

- [`3c68470`](https://github.com/agustinusnathaniel/xtarter/commit/3c684707e7b252dfc5da8c1fc4496436efa40331) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: make profile cache write resilient to concurrent cleanup

  The `writeProfileCache` function now re-creates the cache directory before
  rename, preventing ENOENT errors when parallel processes clean up the
  `.xtarterize/cache` directory between steps.

- Updated dependencies [[`3c68470`](https://github.com/agustinusnathaniel/xtarter/commit/3c684707e7b252dfc5da8c1fc4496436efa40331)]:
  - @xtarterize/core@1.15.1
  - @xtarterize/patchers@1.15.1

## 1.15.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.15.0
  - @xtarterize/patchers@1.15.0

## 1.14.4

### Patch Changes

- Updated dependencies [[`ec142cb`](https://github.com/agustinusnathaniel/xtarter/commit/ec142cbb6e48297f6b12a4729676f283d8a0537d)]:
  - @xtarterize/core@1.14.4
  - @xtarterize/patchers@1.14.4

## 1.14.3

### Patch Changes

- [`0941ef3`](https://github.com/agustinusnathaniel/xtarter/commit/0941ef3e1dd9a3eb31ba031c201b0d36a33995b4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: correct broken skill references in agent skill catalog
  fix: git hooks now work on npm, yarn, and bun package managers
  fix: engines.node raised to >=24 for clear error on unsupported Node versions
  fix: resolve backup filename collision that could cause silent data loss
  fix: add path traversal validation to backup restore for security hardening
  fix: align Vite plugin dryRun output with apply output for reliable diffs
  fix: improve detection cache fingerprint to detect config file changes
- Updated dependencies [[`0941ef3`](https://github.com/agustinusnathaniel/xtarter/commit/0941ef3e1dd9a3eb31ba031c201b0d36a33995b4)]:
  - @xtarterize/core@1.14.3
  - @xtarterize/patchers@1.14.3

## 1.14.2

### Patch Changes

- [`c637a36`](https://github.com/agustinusnathaniel/xtarter/commit/c637a3686e1c32e5a0cb658c2030201dcb5c32b1) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Edge-case hardening across CLI, core, tasks, and UI layers:
  - **CLI** - try/catch guards on `init`, `sync`, `diff`, `add`, `doctor`, and `restore` prevent crashes from individual task failures; `--skip`/`--only` no longer matches phantom empty-string values; `doctor` uses `Promise.allSettled` for resilient diagnostics
  - **Core** - robust atomic writes with temp file cleanup on failure; schema validation guards against corrupted cache entries; fixed React Native + React co-detection; skipped count now correctly tracks explicit skips from check phase
  - **Tasks** - fixed `this.getScripts` undefined crash in `packageScriptsTask`; `commitMsgHook` accepts a package manager parameter instead of hardcoding pnpm; corrected `check()` status detection for `conflict` vs `new`
  - **UI** - merged multi-diff preserves earlier diffs instead of dropping them; JSON `ok` field reflects actual conformance state; multiselect cancel properly aborts
  - **Documentation** - outdated content refreshed (Node.js minimum bumped to 24, missing CLI flags documented, task applicability corrected, path fixes)

- Updated dependencies [[`c637a36`](https://github.com/agustinusnathaniel/xtarter/commit/c637a3686e1c32e5a0cb658c2030201dcb5c32b1)]:
  - @xtarterize/core@1.14.2
  - @xtarterize/patchers@1.14.2

## 1.14.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.14.1
  - @xtarterize/patchers@1.14.1

## 1.14.0

### Patch Changes

- [#59](https://github.com/agustinusnathaniel/xtarter/pull/59) [`07caf22`](https://github.com/agustinusnathaniel/xtarter/commit/07caf22d6eca92bbae24c43c4a08314f846b2c59) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove editorconfig, nvmrc, and agent/skills tasks; simplify AGENTS.md to minimal root; make plop framework-aware
  - Drop `editor/editorconfig` - redundant with linters + VSCode settings
  - Drop `scripts/nvmrc` - `lts/*` too vague to be meaningful
  - Drop `agent/skills` - not a real skill structure, duplicated AGENTS.md content
  - Simplify `agent/agents-md` template to minimal root (description + commands only)
  - Change `codegen/plop` applicable condition to require a detected framework

- Updated dependencies [[`7ddedae`](https://github.com/agustinusnathaniel/xtarter/commit/7ddedaeda4360653ba8bb959e2d9a6164741c17d)]:
  - @xtarterize/core@1.14.0
  - @xtarterize/patchers@1.14.0

## 1.13.11

### Patch Changes

- Updated dependencies [[`e6ee639`](https://github.com/agustinusnathaniel/xtarter/commit/e6ee639237787260dd13616bc45c0482851e5437)]:
  - @xtarterize/core@1.13.11
  - @xtarterize/patchers@1.13.11

## 1.13.10

### Patch Changes

- Updated dependencies [[`dc722ea`](https://github.com/agustinusnathaniel/xtarter/commit/dc722ead5f376e26c217c97cfffc8102a967819a)]:
  - @xtarterize/core@1.13.10
  - @xtarterize/patchers@1.13.10

## 1.13.9

### Patch Changes

- [`355332f`](https://github.com/agustinusnathaniel/xtarter/commit/355332fe44c3a99f22dba8643bbc0bc414428f51) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add General section to skill catalog with always-applicable skills

  Adds 6 general-purpose skills to the `SKILL_CATALOG` that are always
  applicable to any TypeScript project:
  - `opensrc` (vercel-labs/opensrc)
  - `grill-me` (mattpocock/skills)
  - `handoff` (mattpocock/skills)
  - `improve-codebase-architecture` (mattpocock/skills)
  - `write-a-skill` (mattpocock/skills)
  - `caveman` (mattpocock/skills)

- Updated dependencies []:
  - @xtarterize/core@1.13.9
  - @xtarterize/patchers@1.13.9

## 1.13.8

### Patch Changes

- [#48](https://github.com/agustinusnathaniel/xtarter/pull/48) [`825df7b`](https://github.com/agustinusnathaniel/xtarter/commit/825df7bd746aa186c9196586227474fd932c3394) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Re-include ultracite for Biome and Oxlint & Oxfmt task for more consistent configurations.

- Updated dependencies [[`825df7b`](https://github.com/agustinusnathaniel/xtarter/commit/825df7bd746aa186c9196586227474fd932c3394)]:
  - @xtarterize/core@1.13.8
  - @xtarterize/patchers@1.13.8

## 1.13.7

### Patch Changes

- [#46](https://github.com/agustinusnathaniel/xtarter/pull/46) [`5706e0b`](https://github.com/agustinusnathaniel/xtarter/commit/5706e0b1da60b4ed7763d9b3ae7a1862baa49841) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - adopt Effect TS v4 for internal error handling and workflow composition

  **Why Effect v4.**

  The project's async workflows had ad-hoc error handling - `try/catch` with
  `new Error(String(cause))` that lost error type context, couldn't distinguish
  error kinds at the type level, and made it impossible to pattern-match on
  failures. Effect v4 provides `Data.TaggedError` (discriminated unions that
  extend `Error`), `Effect.tryPromise` (typed promise wrapping), `Effect.gen`
  (ergonomic generator-based composition), and `Effect.all` (structured
  concurrency with error aggregation).

  **Approach: boundary pattern, not full migration.**

  Rather than making every function return `Effect<A, E>` (which would require
  all callers to understand Effect), we apply Effect at two levels:
  1. **Internal composition** - async workflows use `Effect.gen` + `yield*`,
     `Effect.all` for concurrency, and `Effect.tryPromise` with typed error
     handlers. This gives us structured error handling without changing
     how consumers call the library.
  2. **Promise boundary** - all public API signatures remain `Promise<T>`.
     `Effect.runPromise` unwraps at the function boundary. Tests require zero
     changes.

  **What changed (26 files, +1857/-1571):**

  Tagged errors and Effect composition:
  - `packages/core/src/errors.ts` (new) - consolidated `Data.TaggedError`
    types: `FileSystemError` (read/write/parse failures), `BackupError`
    (backup operations), `TaskError` (task check/apply failures)
  - `packages/core/src/utils/fs.ts` - every FS operation wraps with
    `Effect.tryPromise` catching as `FileSystemError` instead of generic
    `new Error(String(cause))`
  - `packages/core/src/backup.ts` - backup workflow uses `Effect.gen` for
    sequential steps (access → mkdir → cp → read/write index) with
    `BackupError` typing and atomic index writes
  - `packages/core/src/diagnostics.ts` - parallel checks via `Effect.all`,
    tool execution with `FileSystemError`, all `tryEffect` helpers upgraded
    to tagged errors; exported `tryReadPackageJson` to eliminate 4 copies
    of the null-guard pattern
  - `packages/core/src/preflight.ts` - validation orchestration via
    `Effect.gen` with `FileSystemError`; deduplicated `tryEffect` by
    importing from diagnostics
  - `packages/core/src/resolve.ts` - concurrent task status checks via
    `Effect.all`
  - `packages/core/src/apply.ts` - per-task error handling with `TaskError`,
    same-name tasks continue after failures
  - `packages/core/src/utils/deep-equal.ts` - custom recursion replaced
    with `Equal.equals` from Effect

  Reducing Effect ceremony:
  - `packages/tasks/src/factory/ops.ts` - added `wrapTask(taskId, method, fn)`
    internal helper collapsing the 6-line `Effect.runPromise(Effect.tryPromise)`
    pattern into 1 line
  - `packages/tasks/src/factory/index.ts` - replaced 15 Effect wrappers,
    removed `Effect` import
  - `packages/tasks/src/factory/task.ts` - replaced 3 wrappers, removed
    `Effect` and `TaskError` imports
  - `packages/tasks/src/agent/skills-install.ts` - replaced 3 wrappers,
    removed `Effect` import, fixed hardcoded task IDs in error metadata

  **Trade-offs.**
  - Added Effect v4 beta as a dependency (~44 MB install size, 10 transitive
    deps). Beta stability risk is mitigated by pinning the exact version in
    `pnpm-workspace.yaml` catalog.
  - The initial adoption introduced `Effect.tryPromise` ceremony at every
    call site; subsequent consolidation via `wrapTask` collapsed 21 such
    wrappers into a single 8-line helper, removing the `Effect` import from
    all task factory files.

  **Verification.**

  All 323 existing tests pass unchanged. `Effect.runPromise` at each function
  boundary ensures the Promise-based public API is preserved.

- Updated dependencies [[`5706e0b`](https://github.com/agustinusnathaniel/xtarter/commit/5706e0b1da60b4ed7763d9b3ae7a1862baa49841)]:
  - @xtarterize/core@1.13.7
  - @xtarterize/patchers@1.13.7

## 1.13.6

### Patch Changes

- [`e65b98c`](https://github.com/agustinusnathaniel/xtarter/commit/e65b98c57b3a640365d867befb0e551769841b70) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove redundant default values from biome.json and .oxfmtrc.json templates (formatter.enabled, linter.enabled, semicolons, trailingComma, etc.)

  Add type-safe config interfaces: generated Configuration type from @biomejs/biome schema, upstream OxlintConfig/OxlintEnv types, and local OxfmtConfig type

  Switch commitlint.config.ts output from JSDoc @type to import type { UserConfig }

- Updated dependencies []:
  - @xtarterize/core@1.13.6
  - @xtarterize/patchers@1.13.6

## 1.13.5

### Patch Changes

- [`8dca764`](https://github.com/agustinusnathaniel/xtarter/commit/8dca764cb467e5efe14c130c446c43830469ac9a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(tasks): add -y flag for agent skills install

- Updated dependencies []:
  - @xtarterize/core@1.13.5
  - @xtarterize/patchers@1.13.5

## 1.13.4

### Patch Changes

- [`e46e74a`](https://github.com/agustinusnathaniel/xtarter/commit/e46e74a111a7f26810124764dbb4b5f15dc88464) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: move npx `--yes` flag before package name and add 60s timeout to agent/skills-install

  The `-y` flag was passed after `skills@latest` arguments, so npx still prompted
  "Ok to proceed?" and hung on user input. Moved `--yes` to a npx flag position
  before the package name, and added a 60-second timeout to prevent indefinite
  hanging on slow networks.

- Updated dependencies []:
  - @xtarterize/core@1.13.4
  - @xtarterize/patchers@1.13.4

## 1.13.3

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.13.3
  - @xtarterize/patchers@1.13.3

## 1.13.2

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.13.2
  - @xtarterize/patchers@1.13.2

## 1.13.1

### Patch Changes

- [`f1069d6`](https://github.com/agustinusnathaniel/xtarter/commit/f1069d6bea26aabece3ed030303642e1d3f14693) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: enrich oxlint and biome config templates with additional lint rules

  Add non-recommended rules mapped from typical ESLint configs:
  - Oxlint: max-params, eqeqeq, prefer-const, no-var, prefer-template, no-shadow, consistent-type-definitions, array-type, react rules, vitest overrides, unicorn relaxations, import rules
  - Biome: noExcessiveCognitiveComplexity, useMaxParams, useConsistentTypeDefinitions, useConsistentTestIt overrides

- Updated dependencies []:
  - @xtarterize/core@1.13.1
  - @xtarterize/patchers@1.13.1

## 1.13.0

### Minor Changes

- [#31](https://github.com/agustinusnathaniel/xtarter/pull/31) [`76953e4`](https://github.com/agustinusnathaniel/xtarter/commit/76953e423f4e0c652251f6a9c4d5b3eeefa6e9b7) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add oxlint and oxfmt support with Vite+ auto-detection

  When Vite+ is detected, xtarterize now configures oxlint/oxfmt (via `vp`) instead of Biome as the default linting/formatting stack:
  - **Scripts**: `vp lint` / `vp check` / `vp check --fix` for Vite+ projects (instead of `biome check .` / `biome check --write .`)
  - **Config**: `.oxlintrc.json` (with `consistent-type-imports`, `import/order`, `no-console` rules) and `.oxfmtrc.json` for Vite+ projects
  - **Standalone oxlint**: Direct `oxlint`/`oxfmt` commands when oxlint/oxfmt config exists without Vite+
  - **ESLint detection**: Existing ESLint setups are preserved - no lint tasks are applied
  - **CI**: Single `vp check` step for Vite+ projects (handles fmt + lint + typecheck)
  - **Lint-staged**: Skipped for Vite+ projects (uses `vp staged` via git hooks)
  - **Biome**: Config still generated for IDE fallback, but scripts point to `vp` when Vite+ is present

### Patch Changes

- Updated dependencies [[`76953e4`](https://github.com/agustinusnathaniel/xtarter/commit/76953e423f4e0c652251f6a9c4d5b3eeefa6e9b7)]:
  - @xtarterize/core@1.13.0
  - @xtarterize/patchers@1.13.0

## 1.12.0

### Minor Changes

- [`cff22ee`](https://github.com/agustinusnathaniel/xtarter/commit/cff22ee02d29c62888647e6000c919215a4a7195) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add multi-layer shebang enforcement for CLI binaries
  fix: add missing node shebang to create-xtarter-app CLI entry
  chore: add all-contributors setup

### Patch Changes

- Updated dependencies [[`cff22ee`](https://github.com/agustinusnathaniel/xtarter/commit/cff22ee02d29c62888647e6000c919215a4a7195)]:
  - @xtarterize/core@1.12.0
  - @xtarterize/patchers@1.12.0

## 1.11.0

### Minor Changes

- [`23ccade`](https://github.com/agustinusnathaniel/xtarter/commit/23ccadee1814ce6798fba4d43b09ac6a2b42bb02) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add colored tag utility and per-task spinner animation to CLI
  fix: add workspace flag to pnpm dependency installs in monorepo roots
  chore: bump build target from node18 to node20, add engines.node >=24 to packages

### Patch Changes

- Updated dependencies [[`23ccade`](https://github.com/agustinusnathaniel/xtarter/commit/23ccadee1814ce6798fba4d43b09ac6a2b42bb02)]:
  - @xtarterize/core@1.11.0
  - @xtarterize/patchers@1.11.0

## 1.10.0

### Patch Changes

- Updated dependencies [[`e68ae84`](https://github.com/agustinusnathaniel/xtarter/commit/e68ae84a8dc673547e39bd86a887a6836927b9c7)]:
  - @xtarterize/core@1.10.0
  - @xtarterize/patchers@1.10.0

## 1.9.0

### Minor Changes

- [`34ed365`](https://github.com/agustinusnathaniel/xtarter/commit/34ed3655a5f7c588f77ca9c2484a4b5894ed066c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: changeset-aware release workflow with smart node version detection

  Release workflow task now detects changeset usage and generates the appropriate workflow (changesets/action@v1 for changeset projects, tag-push for others). Smart Node.js version detection from .nvmrc and package.json engines.node, applied to all workflow templates.

### Patch Changes

- Updated dependencies [[`34ed365`](https://github.com/agustinusnathaniel/xtarter/commit/34ed3655a5f7c588f77ca9c2484a4b5894ed066c)]:
  - @xtarterize/core@1.9.0
  - @xtarterize/patchers@1.9.0

## 1.8.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.8.0
  - @xtarterize/patchers@1.8.0

## 1.7.0

### Minor Changes

- [`6b5eb96`](https://github.com/agustinusnathaniel/xtarter/commit/6b5eb961cd6196a148f7ee481474379194e2f3dd) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: extract shared YAML workflow step builder with typed step objects and automated indentation; migrate CI, release, and auto-update workflow templates to use shared helpers

  fix: replace npm-check-updates with native package manager update commands (pnpm update / npm update / yarn upgrade) followed by dedupe in the auto-update workflow

### Patch Changes

- Updated dependencies [[`b2d0b5a`](https://github.com/agustinusnathaniel/xtarter/commit/b2d0b5a35f0b79e277bf736888e5cb0b09e1409c)]:
  - @xtarterize/core@1.7.0
  - @xtarterize/patchers@1.7.0

## 1.6.1

### Patch Changes

- [`acc82f8`](https://github.com/agustinusnathaniel/xtarter/commit/acc82f8b2f1f1ee2695ac85b92b03ef5cb9d1a72) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Internal refactoring: extract shared utilities, reorganize module structure, move deepEqual to @xtarterize/core, and rename apps/cli to apps/xtarterize.

- Updated dependencies [[`acc82f8`](https://github.com/agustinusnathaniel/xtarter/commit/acc82f8b2f1f1ee2695ac85b92b03ef5cb9d1a72)]:
  - @xtarterize/core@1.6.1
  - @xtarterize/patchers@1.6.1

## 1.6.0

### Minor Changes

- [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Improve script merging and task architecture
  - Enhance script merging logic with better conflict resolution
  - Improve task architecture for better maintainability
  - Add tests for scripts and codegen tasks
  - Update apply logic to not include conflicts by default unless explicitly requested

- [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Refactor tasks package with data-driven patterns
  - Consolidate factory into `factory/` directory with proper module structure
  - Make equivalence checks data-driven with `EquivalenceRule[]`
  - Add `factory/equivalence-data.ts` for shared equivalence rules
  - Add `factory/merger.ts` for merge operations
  - Add `factory/package-scripts.ts` for script handling
  - Add `factory/resolver.ts` for task resolution
  - Refine equivalence check for scripts
  - Update factory task, config, and utils

### Patch Changes

- [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Add ADR for pragmatic script merge strategy
  - Document the decision to use data-driven equivalence rules
  - Explain the factory consolidation approach
  - Provide rationale for script merging architecture

- [`890eab5`](https://github.com/agustinusnathaniel/xtarterize/commit/890eab57054e0b953cb42ba0884e0b2c6770bc82) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix TypeScript build error for type imports
  - Add `type` modifier to `PackageScriptsMap` import in `factory/index.ts`
  - Fixes: `"PackageScriptsMap" is not exported` build error with tsdown/rolldown

- Updated dependencies [[`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105), [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105)]:
  - @xtarterize/core@1.6.0
  - @xtarterize/patchers@1.6.0

## 1.5.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.5.0
  - @xtarterize/patchers@1.5.0

## 1.4.4

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.4.4
  - @xtarterize/patchers@1.4.4

## 1.4.3

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.4.3
  - @xtarterize/patchers@1.4.3

## 1.4.2

### Patch Changes

- [`d74c677`](https://github.com/agustinusnathaniel/xtarterize/commit/d74c677de59f9a446318fd9b61c7106a385d41a4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: add antd, heroui, chakra-ui agent skills check

- Updated dependencies []:
  - @xtarterize/core@1.4.2
  - @xtarterize/patchers@1.4.2

## 1.4.1

### Patch Changes

- Updated dependencies [[`5f5fe9a`](https://github.com/agustinusnathaniel/xtarterize/commit/5f5fe9a2df17274a71afcb853cba4e684c0499ec)]:
  - @xtarterize/patchers@1.4.1
  - @xtarterize/core@1.4.1

## 1.4.0

### Minor Changes

- [`52511f0`](https://github.com/agustinusnathaniel/xtarterize/commit/52511f048510f2bfdd81afccd97545eb69d1264d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add pnpm workspace catalog for centralized dependency versions

  feat(tasks): add editorconfig, npmrc, nvmrc, lint-staged, and git hooks tasks

  refactor(factory): add depCondition option and dynamic filepath support to PackageJsonTask

### Patch Changes

- [`52511f0`](https://github.com/agustinusnathaniel/xtarterize/commit/52511f048510f2bfdd81afccd97545eb69d1264d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(tasks): exclude .agents and .claude dirs from Biome file includes

  fix(tasks): make knip task applicable to all projects with format-aware config

  fix(tasks): replace non-null assertions with type-safe depName guards

- Updated dependencies [[`52511f0`](https://github.com/agustinusnathaniel/xtarterize/commit/52511f048510f2bfdd81afccd97545eb69d1264d), [`52511f0`](https://github.com/agustinusnathaniel/xtarterize/commit/52511f048510f2bfdd81afccd97545eb69d1264d)]:
  - @xtarterize/core@1.4.0
  - @xtarterize/patchers@1.4.0

## 1.3.0

### Minor Changes

- [`3534a6f`](https://github.com/agustinusnathaniel/xtarterize/commit/3534a6f981ba5ac41fed9658cd06f77560979dfb) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Expand skills-install catalog with 20+ new stack-specific skills and refactor to declarative array format
  - Refactored `getSkillsToInstall` from imperative `if/push` blocks to a declarative `SKILL_CATALOG` array with per-skill `condition` functions for easier maintenance
  - Added new skills across multiple categories:
    - **Frontend/UI**: `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance`
    - **React**: `react-dev`, `react-useeffect`
    - **Vue/Nuxt**: `vue`, `vue-best-practices`, `nuxt`
    - **Expo/RN**: `upgrading-expo`, `vercel-react-native-skills`
    - **Build tools**: `vite`, `vitest`, `tsdown`, `turborepo`
    - **Database/Auth**: `supabase-postgres-best-practices`, `postgres-drizzle`, `redis-best-practices`, `better-auth-best-practices`, `create-auth-skill`
    - **AI/SDKs**: `ai-sdk`
    - **Specialized**: `remotion-best-practices`
  - Updated tests and documentation to reflect the expanded catalog

### Patch Changes

- Updated dependencies [[`3534a6f`](https://github.com/agustinusnathaniel/xtarterize/commit/3534a6f981ba5ac41fed9658cd06f77560979dfb)]:
  - @xtarterize/core@1.3.0
  - @xtarterize/patchers@1.3.0

## 1.2.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.2.1
  - @xtarterize/patchers@1.2.1

## 1.2.0

### Minor Changes

- [`ccd9287`](https://github.com/agustinusnathaniel/xtarterize/commit/ccd9287afd967ed1ea0ef0c64b4a4a468e95b550) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add `patchJson` for surgical JSON text edits using `jsonc-parser`

  Replaced `JSON.stringify(mergeJson(...), null, 2)` with `patchJson`, which performs byte-level text edits via Microsoft's [`jsonc-parser`](https://github.com/microsoft/node-jsonc-parser). This preserves:
  - Comments (`// inline` and `/* block */`)
  - Key ordering
  - Whitespace and indentation style
  - Trailing commas (in JSONC)

  Applies to all JSON config tasks: `createJsonMergeTask`, `createMultiFileJsonMergeTask`, and `createPackageJsonTask`.

  **BREAKING CHANGE for consumers:** `@xtarterize/patchers` now requires `jsonc-parser` as a runtime dependency. The CLI bundler marks it as `neverBundle` to avoid inline bundling issues.

- [`ccd9287`](https://github.com/agustinusnathaniel/xtarterize/commit/ccd9287afd967ed1ea0ef0c64b4a4a468e95b550) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: smart equivalence detection across all task types

  Tasks now detect equivalence at the **value/content level**, not just by key name. This prevents redundant or conflicting diffs when the same configuration already exists in a different form.

  **Package scripts** - `createPackageJsonTask` skips adding a script if the **exact same command string** already exists under any script name. For example, `"type:check": "tsc --noEmit"` prevents adding `"typecheck": "tsc --noEmit"`.

  **JSON config `extends`** - Added `normalizeExtends` helper. `"extends": "config:base"` is now treated as equivalent to `"extends": ["config:base"]"` during comparison. Used by `biomeTask` and `renovateTask`.

  **Text files** - `createSimpleFileTask` now normalizes line endings (`\r\n` → `\n`) before comparing content, preventing false mismatches on CRLF files.

  **Behavior change:** Tasks that previously returned `conflict` for script mismatches now return `patch` and only add the _missing_ scripts. Existing scripts are never overwritten.

### Patch Changes

- [`ccd9287`](https://github.com/agustinusnathaniel/xtarterize/commit/ccd9287afd967ed1ea0ef0c64b4a4a468e95b550) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: `renovateTask` and `biomeTask` extends handling
  - Converted `renovateTask` from `createSimpleFileTask` to `createJsonMergeTask` so it properly deep-merges with existing `renovate.json` / `renovate.json5` configs instead of conflicting when the file already exists
  - Fixed `biomeTask` to handle string-form `extends` values (e.g., `"extends": "ultracite"`) in addition to arrays
  - Added `checkFn` to `renovateTask` for proper `skip` detection when the config already matches

- [`ccd9287`](https://github.com/agustinusnathaniel/xtarterize/commit/ccd9287afd967ed1ea0ef0c64b4a4a468e95b550) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: resolveTaskFile incorrectly stripping `.config` from filenames

  `resolveTaskFile` used `filepath.replace(/\.[^.]+$/, '')` which stripped the `.config` suffix from names like `commitlint.config.ts`, causing the file finder to search for `commitlint.ts` instead of `commitlint.config.ts`. The logic now checks whether the existing extension is in the allowed list before stripping, and falls back to searching with the full filename.

- [`5b93cc4`](https://github.com/agustinusnathaniel/xtarterize/commit/5b93cc443fbe95d6ec777daa1f47e4520e25f3e1) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - chore: update dependencies to latest safe versions
  - `@clack/prompts` ^1.2.0 → ^1.3.0
  - `astro` ^6.1.10 → ^6.2.1
  - `sharp` ^0.34.3 → ^0.34.5
  - `pnpm` ^10.24.0 → ^10.33.2 (packageManager)
  - `turbo` ^2.9.6 → ^2.9.7
  - `defu` ^6.1.4 → ^6.1.7
  - `js-yaml` ^4.1.0 → ^4.1.1
  - Removed deprecated `@types/diff` (diff@9 ships built-in types)
  - `@tailwindcss/vite` kept at 4.2.2 (4.2.4 incompatible with current Vite)

- Updated dependencies [[`ccd9287`](https://github.com/agustinusnathaniel/xtarterize/commit/ccd9287afd967ed1ea0ef0c64b4a4a468e95b550), [`5b93cc4`](https://github.com/agustinusnathaniel/xtarterize/commit/5b93cc443fbe95d6ec777daa1f47e4520e25f3e1)]:
  - @xtarterize/patchers@1.2.0
  - @xtarterize/core@1.2.0

## 1.1.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.1.1
  - @xtarterize/patchers@1.1.1

## 1.1.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.1.0
  - @xtarterize/patchers@1.1.0

## 1.0.1

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.0.1
  - @xtarterize/patchers@1.0.1

## 1.0.0

### Patch Changes

- Updated dependencies []:
  - @xtarterize/core@1.0.0
  - @xtarterize/patchers@1.0.0
