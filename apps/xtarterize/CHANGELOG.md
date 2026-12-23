# xtarterize

## 2.3.2

### Patch Changes

- [#298](https://github.com/agustinusnathaniel/xtarter/pull/298) [`0467f02`](https://github.com/agustinusnathaniel/xtarter/commit/0467f029079e0b8807d4bb825b77d60f5cbeb49a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix the generated `auto-update.yml` workflow being invalid YAML, so GitHub never ran it. An unquoted commit message contained a colon. Existing copies show as a conflict: run `xtarterize sync --include-conflicts --only ci/auto-update`, or quote the `commit-message` and `title` values yourself.

- [#299](https://github.com/agustinusnathaniel/xtarter/pull/299) [`08ef5c8`](https://github.com/agustinusnathaniel/xtarter/commit/08ef5c88c50bb6bc6c523e1c08865ecc50fb603c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix Biome rejecting its own config after `init` on a new Next.js app. create-next-app pins a Biome older than the one Ultracite needs, so adding Ultracite now also updates Biome. `@types/node` is likewise updated when Vitest is added, because npm refused to install anything for such an app. If an earlier run left Biome reporting unknown keys, run `npm install -D @biomejs/biome@latest`, or the same with your package manager.

- [#299](https://github.com/agustinusnathaniel/xtarter/pull/299) [`08ef5c8`](https://github.com/agustinusnathaniel/xtarter/commit/08ef5c88c50bb6bc6c523e1c08865ecc50fb603c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `next build` and `typecheck` failing after `init` because `commitlint.config.ts` imported `@commitlint/types`, which was never installed. The Commitlint task now installs the packages its config uses, which also fixes `czg`. Run `xtarterize sync` to repair an existing project.

- [#299](https://github.com/agustinusnathaniel/xtarter/pull/299) [`08ef5c8`](https://github.com/agustinusnathaniel/xtarter/commit/08ef5c88c50bb6bc6c523e1c08865ecc50fb603c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix every commit failing after `init` in new Vite, Next.js, and ESLint projects.
  - Oxlint projects now also get Oxfmt, which the generated scripts and pre-commit hook need. In an existing project, run `xtarterize add lint/oxfmt`.
  - ESLint and Prettier projects no longer get a lint-staged config that runs Biome. If you have one, change `.lintstagedrc.json` to run your own tools.
  - The commit wizard hook called a script that did not exist and stopped commits made outside a terminal. It now opens only for a plain `git commit` in a terminal. `xtarterize sync` replaces old hooks you have not edited.

- [#296](https://github.com/agustinusnathaniel/xtarter/pull/296) [`ebae1d0`](https://github.com/agustinusnathaniel/xtarter/commit/ebae1d042caf001ca6e66fb46ceb356bba02d987) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `init` and `sync` breaking lint in projects that have an `.oxlintrc.json` or `.oxfmtrc.json`, such as new Vite apps. They added an `oxlint.config.ts` or `oxfmt.config.ts` beside it, and Oxlint and Oxfmt refuse to run with both. The existing file is now kept as the only config. If an earlier run left you with both, delete the one you don't want.

- [#296](https://github.com/agustinusnathaniel/xtarter/pull/296) [`ebae1d0`](https://github.com/agustinusnathaniel/xtarter/commit/ebae1d042caf001ca6e66fb46ceb356bba02d987) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `ts/paths` breaking `tsc` in projects on TypeScript 7, which removed `baseUrl`. The `@/*` alias is now added without it, and an existing alias without `baseUrl` no longer shows as a conflict. If an earlier run added `"baseUrl": "."` to your `tsconfig.json`, delete that line when you move to TypeScript 7.

- [#298](https://github.com/agustinusnathaniel/xtarter/pull/298) [`0467f02`](https://github.com/agustinusnathaniel/xtarter/commit/0467f029079e0b8807d4bb825b77d60f5cbeb49a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix every `pnpm` and `yarn` command failing after `init` with "expected a semver version" on Corepack 0.35 and older, which Node 24 shipped with. `quality/package-engines` now also sets `packageManager` to the installed version when it adds `devEngines.packageManager`. If an earlier run left you with this error, add the field yourself, for example `"packageManager": "pnpm@12.30.1"`, or update Corepack.

- [#298](https://github.com/agustinusnathaniel/xtarter/pull/298) [`0467f02`](https://github.com/agustinusnathaniel/xtarter/commit/0467f029079e0b8807d4bb825b77d60f5cbeb49a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `init` exiting `1` in new React apps because agent skills it installs had moved to other repositories. `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, and `fixing-motion-performance` now come from `ibelick/skills`, `vue-best-practices` from `vuejs-ai/skills`, and `tsdown` from `rolldown/tsdown`. `mobile-app-shell` is now `expo-app-foundations`, and the retired `webhook-integration` and `release-notes` are gone. When a repository no longer has a skill, the skills from the others are still installed.

- [#298](https://github.com/agustinusnathaniel/xtarter/pull/298) [`0467f02`](https://github.com/agustinusnathaniel/xtarter/commit/0467f029079e0b8807d4bb825b77d60f5cbeb49a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `check` reporting missing agent skills right after `init`. `context-engineering` and `ci-cd-and-automation` were selected only once `AGENTS.md` or a workflow existed, which `init` itself creates. They are now installed in the same run.

- [#299](https://github.com/agustinusnathaniel/xtarter/pull/299) [`08ef5c8`](https://github.com/agustinusnathaniel/xtarter/commit/08ef5c88c50bb6bc6c523e1c08865ecc50fb603c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix the first `git push` failing after `init` because the pre-push hook runs `test` and a new project has none. The generated script is now `vitest run --passWithNoTests`. An existing `test` script is left alone.

## 2.3.1

### Patch Changes

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Add regression coverage for `add --format json` without a task selection: locks in the sealed single-line JSON envelope reporting the interactive-terminal requirement instead of prompting, so automation never hangs and `JSON.parse(stdout)` never crashes.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Seal badge-write failures in `check --badge <path>`: a `fs.writeFile` rejection (e.g. nonexistent directory) previously escaped as a raw node error dump with empty stdout, breaking `JSON.parse(stdout)` consumers. The failure now goes through the standard `reportCommandFailure` envelope (`{badgePath, error, errors, ok: false}` single-line JSON on stdout in JSON mode; one-line `logError` in terminal mode), exit code 1, and the audit summary no longer renders after the failed write. The `--badge -` stdout path is unchanged.

- [#294](https://github.com/agustinusnathaniel/xtarter/pull/294) [`5f7e35f`](https://github.com/agustinusnathaniel/xtarter/commit/5f7e35fedd4219f1c8e80ae1124558916f37aeb8) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `CI=1` not turning on quiet mode. Only `CI=true` did, so with `CI=1`, `init`, `sync`, and `add` showed a prompt, applied nothing, and still exited `0`. Both values now behave the same, as documented.

- [#275](https://github.com/agustinusnathaniel/xtarter/pull/275) [`6d44ade`](https://github.com/agustinusnathaniel/xtarter/commit/6d44adeeb5b6b3ee54b24a4efcea378128118f71) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix swallowed task-check failures in the plan/apply/dry-run pipeline: a task whose `check` throws now keeps its `checkError` on the plan entry, is excluded from dry-run scheduling, dependency collection, and apply execution, and forces `ok: false` with the failure surfaced in `errors`. `diff --format json` no longer reports `ok: true` for check failures, and `add --all --include-conflicts` / `init --include-conflicts` no longer apply check-threw tasks.

- [#276](https://github.com/agustinusnathaniel/xtarter/pull/276) [`d92cd75`](https://github.com/agustinusnathaniel/xtarter/commit/d92cd753a7f4d811bb82a59ef8f6ef9c3f98b4c6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix check-threw tasks masquerading as ordinary conflicts in selection and display paths: `add --all` now excludes tasks whose `check` threw from the applicable selection (regardless of `--include-conflicts`) and warns naming them, the interactive picker renders a distinct "check failed" hint instead of "conflict" while keeping them unselected, `sync`/`init` exclude them from the actionable set and still report the failure with `ok: false`, and `list`/`check` mark them terminal-side plus an additive `checkError` field in JSON. Plan/apply outcome semantics from [#275](https://github.com/agustinusnathaniel/xtarter/issues/275) are unchanged.

- [#279](https://github.com/agustinusnathaniel/xtarter/pull/279) [`5e2c9ab`](https://github.com/agustinusnathaniel/xtarter/commit/5e2c9ab5db3191cc65237dcb3e1db44054ae467f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix remaining JSON-stdout contract holes so every `--format json` / `--json` invocation emits exactly one machine-readable object with an `ok` + `errors` envelope: dry-run failures now thread `errors` through the diff payload (`ok: false` with the failure messages instead of an `errors`-less payload), cancellation emits `{ok: false, cancelled: true, message}` on stdout in JSON mode (human `logInfo` path unchanged), and `Effect` runtime failures emit `{ok: false, error, errors}` on stdout in JSON mode (stderr keeps the detailed log). `check`, `list`, `query`, and `doctor` payloads now always carry `errors` (empty on success), and command failures with a single `error` gain the matching `errors` array. Terminal output is unchanged.

- [#286](https://github.com/agustinusnathaniel/xtarter/pull/286) [`edc5862`](https://github.com/agustinusnathaniel/xtarter/commit/edc58621ecd8162ea9c17e5fab8814ed6c916c4f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix two detection bugs that could skip needed setup or add duplicates. A Vite config that only mentions a plugin name in a comment, or in a similar identifier, no longer counts as already having that plugin, so the plugin is added. A script run through a package runner, such as `npx biome check`, is now recognised as the same as `biome check .`, so no duplicate script is added beside it.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Invalid `--format` values now fail instead of silently falling back to terminal output. Any value other than `terminal` or `json` reports `Invalid --format "<value>": expected "terminal" or "json"` as a machine-readable `{"error","ok":false}` payload on stdout when `--json` is present (including `--format bogus --json`), otherwise as human text on stderr, with exit code 1. Valid `--format json`, `--format terminal`, `--json`, and absent-flag behavior is unchanged. The check runs once in the shared `openRuntime` layer so every command that accepts `--format` is covered.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `check`, `list`, `query`, and `doctor` rejecting `--format json`: the runtime already honored the flag via `resolveRuntimeContext`, but citty rejected it as "Unknown option" because it was missing from the command `args`, leaving stdout empty so `JSON.parse(stdout)` crashed. These commands now declare `...formatArgs` (or `format: formatArg` for query) and route `args.format === 'json'` into the existing `jsonMode` edge, matching `diff`, `init`, `sync`, `add`, `undo`, and `restore`. Additive only — existing `--json` automation is unaffected.

- [#293](https://github.com/agustinusnathaniel/xtarter/pull/293) [`ce001f6`](https://github.com/agustinusnathaniel/xtarter/commit/ce001f6e477bbebe2f02aff753a3cd5183ca7d88) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Commands that only read, such as `check`, `list`, `diff`, `query`, `doctor`, and `--dry-run`, no longer create or edit the project's `.gitignore`. The `/.xtarterize/` entry is now added when a run is about to save backups. `doctor` can now warn that `.gitignore` is missing, because the command no longer creates it first.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(xtarterize): emit the JSON error envelope for an invalid --format value even without --json

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix the invocation guard so unknown-option and unknown-command errors seal to the JSON envelope (`{ok: false, error, errors}`) on stdout when `--json` or `--format json` is present, mirroring every other JSON-mode failure path; the human stderr lines and exit code are unchanged, and terminal invocations are byte-identical. `create-xtarter-app` is unaffected (opt-in resolver).

- [#290](https://github.com/agustinusnathaniel/xtarter/pull/290) [`df7dbad`](https://github.com/agustinusnathaniel/xtarter/commit/df7dbad6508055c25a2c89300ff7626fdc91af4f) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Keep `--json` stdout to exactly one JSON line in two cases that broke it:
  - Installing agent skills printed the skills CLI's progress before the JSON. That progress now goes to stderr, with and without `--json`.
  - Pressing Ctrl+C while `restore` or `undo` was reading backups could print a second JSON line and exit `1` instead of `0`.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `query` without a query now emits a machine-readable `{"error":"Query required","errors":[...],"ok":false}` payload on stdout in JSON mode (`--json` or `--format json`) with exit code 1, instead of citty printing help to stdout so `JSON.parse(stdout)` crashed.

- [#277](https://github.com/agustinusnathaniel/xtarter/pull/277) [`bddc2a5`](https://github.com/agustinusnathaniel/xtarter/commit/bddc2a548f3442d61664996e16d042f9efc090ca) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `query --json` success envelope to include `ok: true`, matching every other JSON envelope (`check`, `list`, `doctor`, `diff`, `run`, `undo`, `restore`) and the `query` failure envelope (`ok: false`). Generic `if (!payload.ok)` automation no longer treats a successful query as a failure.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `query --json` breaking line-delimited consumers: `formatQueryResult` now emits compact single-line JSON like every other envelope instead of pretty-printing across many lines.

- [#273](https://github.com/agustinusnathaniel/xtarter/pull/273) [`6b2c1ab`](https://github.com/agustinusnathaniel/xtarter/commit/6b2c1ab79f579a0a93face880dae2e1fad3f82f2) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `query` now reports invalid `--limit` and `--threshold` values as a machine-readable `{"error","ok":false}` payload on stdout when `--json` is active, matching the `restore`/`undo` convention, instead of plain-text stderr with empty stdout.

  `init --compose` now reports a non-numeric `--threshold` the same way (`{"error","ok":false}` on stdout with `--json`, human stderr otherwise, exit 1). Out-of-range `init --compose --threshold` values are now rejected like `query` (same message, same JSON/terminal reporting), and `--threshold` without `--compose` stays ignored.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `restore` without a file path now emits a machine-readable `{"error":"File path required","errors":[...],"ok":false}` payload on stdout in JSON mode (`--json` or `--format json`) with exit code 1, instead of citty printing 17 lines of help to stdout so `JSON.parse(stdout)` crashed. The positional is now `required:false` (matching `add taskId`) so the existing `validateRestoreArgs` envelope runs; terminal behavior keeps exit 1 with the human error on stderr and empty stdout.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix blocked/empty JSON envelopes dropping `hint` and `message`: `formatRunResult` now preserves the outcome's remediation hint and message alongside `errors` and `ok`, matching the terminal reporter which already surfaces both. Additive only — existing `errors`/`ok` automation is unaffected.

- [#280](https://github.com/agustinusnathaniel/xtarter/pull/280) [`766223f`](https://github.com/agustinusnathaniel/xtarter/commit/766223fc52315fb7d7cbc0c5ded7da17902ef49d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix SIGINT in JSON mode emitting empty stdout: `runCliProgram` now prints a single machine-readable cancelled envelope (`{cancelled: true, errors: [], message: 'Cancelled', ok: false}`, matching the prompt-cancel reporter shape) before exiting 0. Terminal SIGINT behavior is unchanged.

- [#289](https://github.com/agustinusnathaniel/xtarter/pull/289) [`f0a3885`](https://github.com/agustinusnathaniel/xtarter/commit/f0a388530b209fc54dbe7f388abd5c0272cc0740) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Read each task's status, diff, and dependencies in one pass instead of three, so `diff`, `init`, `sync`, and `add` do less file work and a preview always matches the reported status.
  - `--timing` now shows real check times during a run (they were always 0ms), and the separate Dry-run column and `dryRunMs` JSON field are gone because there is no separate dry run.
  - A task that fails while collecting its dependencies no longer aborts the whole run; it is reported like any other failed check.
  - `add <task>` at a workspace root, for a task that normally runs only in packages, now reports the task's real status. A conflict exits 1 with the conflict message; it used to report success with the task skipped.
  - Failed checks read `Failed to check <task>: <reason>` in every command's `errors`; `diff` and apply runs used `<task>: <reason>` before.

- [#295](https://github.com/agustinusnathaniel/xtarter/pull/295) [`56392c2`](https://github.com/agustinusnathaniel/xtarter/commit/56392c2f167a239c406291f41fed5f373ac6f2f6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix prompts that get no answer, as in a Docker build or cron job, exiting `0` after doing nothing. If input ends before the answer, the command now exits `1` and says which flags skip the question. Answers piped in still work.

- [#284](https://github.com/agustinusnathaniel/xtarter/pull/284) [`522a8e4`](https://github.com/agustinusnathaniel/xtarter/commit/522a8e45da806d55396e0596ea43d9e2a557fa4b) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix `undo` deleting files when the backup index is damaged. An unreadable `.xtarterize/backups/.index.json` was treated as "no backup exists", so `undo` removed files it should have restored and reported success. `undo` and `restore` now leave the files alone, name the damaged index, and exit 1.

## 2.3.0

### Minor Changes

- [#267](https://github.com/agustinusnathaniel/xtarter/pull/267) [`374e291`](https://github.com/agustinusnathaniel/xtarter/commit/374e2913cea4a0faab124d5dd909d7954d65f3ad) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - New Oxlint configs extend the landmines layer.
  - When xtarterize creates an Oxlint config, standalone or as the `lint` block of a Vite+ `vite.config`, it now extends `@xtarter/config/oxlint/landmines` after the detected layers (`ultracite/oxlint/landmines` with `--eject`), repeats its `jsPlugins` at the root so Knip sees the plugin, and installs `@interfere/landmines`. The rules catch shortcuts coding agents take to get a green check: module mocks of the code under test, fixed sleeps, retries, raised timeouts, and comments narrating the diff. They also reject most comments, annotated return types, and `.spec.ts` names.
  - Existing Oxlint configs are unchanged: sync never adds the layer, and a config without it still passes the check. To adopt it, extend the layer and install `@interfere/landmines`.
  - Running `init` on an existing codebase with no Oxlint config yet applies the rules to its existing code. Projects that name tests `.spec.ts` (Playwright, Cypress, Angular, NestJS) should turn off `landmines-structure/test-file-names`.
  - The generated `plopfile.ts` now passes Ultracite and landmines: no header comment, a named arrow function, and plop's `NodePlopAPI` type instead of `any`. An existing `plopfile.ts` from the old template is reported as a conflict until you accept the new one.

### Patch Changes

- [#271](https://github.com/agustinusnathaniel/xtarter/pull/271) [`3539e99`](https://github.com/agustinusnathaniel/xtarter/commit/3539e99b6db1a70f56042c67e6269fdcbd36ca57) Thanks [@sznm-hermes](https://github.com/apps/sznm-hermes)! - `doctor` now checks Oxlint and Oxfmt installation when they are declared in `package.json`. Previously the tools group silently skipped the default Vite+ lint stack, so a project missing `oxlint` or `oxfmt` got no diagnostic where `doctor` should report one.

- [#265](https://github.com/agustinusnathaniel/xtarter/pull/265) [`e4c547c`](https://github.com/agustinusnathaniel/xtarter/commit/e4c547cd42f970cb476117468a7e9c17cfd65d77) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `editor/vscode` now maps `.css` files to Tailwind CSS only when Tailwind is detected, instead of in every Vite project. Vite+ projects are also detected as Vite before they have a `vite.config.*`, so a second `xtarterize init` on a fresh Vite+ project no longer changes `.vscode/settings.json` or adds the Vite agent skill after the first run wrote `vite.config.ts`.

## 2.2.0

### Minor Changes

- [#258](https://github.com/agustinusnathaniel/xtarter/pull/258) [`33f4178`](https://github.com/agustinusnathaniel/xtarter/commit/33f41789f50a131d87363398b93297ce78a294d8) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Lint and format configs now extend `@xtarter/config` by default. New `biome.json`, `oxlint.config.ts`, and `oxfmt.config.ts` files are a few lines long, and rule updates arrive as a dependency bump. Pass `--eject` to `init`, `sync`, or `add` to write the full rule set into the file instead. Oxfmt now sorts imports into the same groups as Biome (built-ins and packages, then aliases, then relative paths), so the next format run may reorder imports in Oxfmt projects. Existing configs keep their form: a config that already extends `@xtarter/config` is checked for newly detected layers (for example after adding React), and any other config is updated as before.

  ESLint and Prettier are reported once as unsupported, by the run and by `doctor`. ESLint skips the linting tasks and Prettier skips the formatting tasks, so a Vite+ project with ESLint now gets Oxfmt, and a project with Prettier no longer gets Biome on top of it. Prettier is now detected from its config files and dependency.

  Generated Biome configs put `useConsistentTestIt` in the `style` group, where Biome 2.6 expects it. Earlier configs had it under `nursery`, which Biome 2.6 rejects; `sync` moves it.

### Patch Changes

- [#261](https://github.com/agustinusnathaniel/xtarter/pull/261) [`ee41e44`](https://github.com/agustinusnathaniel/xtarter/commit/ee41e4415b443ba075626a7d1afdc21e541c2d36) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Vite+ projects now get the xtarter lint and format rules. Vite+ reads Oxlint and Oxfmt settings only from the `lint` and `fmt` blocks of `vite.config.ts`, so the `oxlint.config.ts` and `oxfmt.config.ts` files xtarterize wrote there were ignored: `vp fmt` used its defaults and `vp lint` ran only the default rules. In a Vite+ project without a standalone Oxlint or Oxfmt config, `lint/oxlint` and `lint/oxfmt` now write those blocks into `vite.config.ts` (creating it when missing), in the managed form by default or the full rule set with `--eject`. Projects that already have standalone files keep them; delete `oxlint.config.ts` and `oxfmt.config.ts` and run `xtarterize sync` to move the settings into `vite.config.ts`.

## 2.1.0

### Minor Changes

- [#239](https://github.com/agustinusnathaniel/xtarter/pull/239) [`4621516`](https://github.com/agustinusnathaniel/xtarter/commit/46215167d695513cb903d8f8eeb3ec7bef4821f1) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Interactive runs now let you choose which agent skills to install. Before the skills task applies, pick **Install all**, **Choose…**, or **Skip**; choosing lists the missing skills grouped by category, where selecting a group heading toggles the whole group. Runs with `--yes`, JSON output, or without a terminal still install every applicable skill.

### Patch Changes

- [#248](https://github.com/agustinusnathaniel/xtarter/pull/248) [`7f6dfea`](https://github.com/agustinusnathaniel/xtarter/commit/7f6dfea9f3b11d9bddfe99b38b538854a6df06ea) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `xtarterize add` now shows the diff hunks and `+/-` stats before asking to apply a change, matching `diff` and `init --dry-run`. A `pnpm-workspace.yaml` without a `packages:` key (such as the single-package placeholder or a pnpm settings-only file) no longer marks the project as a monorepo, so a second `init` run no longer rewrites `.vscode/settings.json` or switches task scope filtering.

- [#238](https://github.com/agustinusnathaniel/xtarter/pull/238) [`a24836e`](https://github.com/agustinusnathaniel/xtarter/commit/a24836e6b83de9e9e3ac8b42637f22886e70ac39) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Update runtime dependencies to their latest releases, including `@clack/prompts` 1.8 and Effect 4.0.4.

## 2.0.4

## 2.0.3

### Patch Changes

- [#222](https://github.com/agustinusnathaniel/xtarter/pull/222) [`81fd81a`](https://github.com/agustinusnathaniel/xtarter/commit/81fd81ae3081921f55d737851ad7f3354a11f485) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Select new agent skills by detected project capabilities, including web UI, React Native, Sonner, test runners, API and security dependencies, Git workflows, and agent instructions.

## 2.0.2

## 2.0.1

### Patch Changes

- [#202](https://github.com/agustinusnathaniel/xtarter/pull/202) [`ad4781e`](https://github.com/agustinusnathaniel/xtarter/commit/ad4781e2154dcab523e8806b316021f22b5a9e9a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Restore task search recall for related words

  `query` and `init --compose` find tasks from related phrasings again: `typing`
  reaches strict TypeScript, `updates` the dependency updater, and `code` the VS
  Code task. Multi-word queries like `auto update` rank the exact phrase first.

  A 33-query check went from 83 results (0.580 mean top-1 relevance) to 168
  (0.834), near the 191 and 0.783 before 2.0.0. Alias hits are discounted; direct
  hits win. See ADR 039. Patch: no command, dependency, or config change.

## 2.0.0

### Major Changes

- [#199](https://github.com/agustinusnathaniel/xtarter/pull/199) [`6eac520`](https://github.com/agustinusnathaniel/xtarter/commit/6eac52055fa601a3c1092e372195138cb93c1582) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove external task plugins and the Promise task contract

  External task plugin loading is removed: the `plugins` key in `.xtarterizerc`,
  `.xtarterizerc.json`, `.xtarterizerc.json5`, or the `"xtarterize"` key in
  `package.json` is no longer read. Existing configs keep supporting `only` and
  `skip` task selection with the same precedence rules.

  `PromiseTask` and `EffectTask` collapse into a single Effect-only `Task`
  interface. `toTaskEffect()` remains as the normalizer for synchronous and
  Promise-returning spec functions at the task-factory seam, and built-in tasks
  are unchanged.

  **Breaking:** any project that configured `plugins` will no longer load those
  task packages. Remove the `plugins` entries and use built-in tasks instead.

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

- [#199](https://github.com/agustinusnathaniel/xtarter/pull/199) [`fac0f63`](https://github.com/agustinusnathaniel/xtarter/commit/fac0f63c0f3afb78f8f515b81c589d85531f4240) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix the CLI failure contract and keep manifest errors typed
  - `runCliProgram` now returns `A | undefined` instead of promising a value it
    cannot produce on failure or interrupt, and `query` returns early when extra
    task statuses are interrupted instead of crashing.
  - `writeRunManifest` wraps raw filesystem failures in `BackupError` with the
    original message, and `liftBackup` no longer casts arbitrary rejections.
  - `resolveProjectTasks` maps project-detection rejections to `TaskError`
    instead of leaking them as defects.

- [#199](https://github.com/agustinusnathaniel/xtarter/pull/199) [`d3b94ae`](https://github.com/agustinusnathaniel/xtarter/commit/d3b94ae7201278ba705f508e291e69f9f0a0f14c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove synonym expansion from task query scoring

  The `query` command and `init --compose` no longer expand query terms through a
  hardcoded synonym map. Scoring still tokenizes the query and matches tokens
  against task metadata with stemming (0.95), fuzzy (0.85), prefix (0.75), and
  substring (0.55) tiers, so the documented rankings for "strict typescript",
  "ci pipeline", "linting and formatting tool", "react testing", and
  "dependency updates" are unchanged.

  Queries that matched through a synonym still match their tasks but score much
  lower: "types" still ranks `ts/strict` first, "updates" still ranks
  `deps/renovate` first, and "code" still ranks `editor/vscode` second. "typing"
  now returns no results. Broaden the query or lower `--threshold` when that
  happens. Recorded in ADR 038.

  Patch rather than major: the CLI contract still works, and no dependency or
  generated config format changed. A major bump for the fixed group is already
  pending from the plugin-removal changeset, so this rides the same release.

## 1.25.2

### Patch Changes

- [#198](https://github.com/agustinusnathaniel/xtarter/pull/198) [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Correct CLI option handling and quiet-mode output
  - Flags must be passed after the command (`xtarterize check --json`). Entry-level flags such as `xtarterize --json check` are rejected by the invocation guard instead of being silently dropped.
  - Removed the dead `check --verbose` flag; `check` always reports the tool and configuration diagnostics it runs.
  - `list --quiet` no longer prints the timing block, and `init --compose --quiet` no longer prints plan banners.

- [#191](https://github.com/agustinusnathaniel/xtarter/pull/191) [`8df2e74`](https://github.com/agustinusnathaniel/xtarter/commit/8df2e7446b2db7d0c5fc6dca7070c3806f53d6a2) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Align project detection with the detection registry
  - Workspace packages under `services/` are detected consistently with `packages/` and `apps/`, and `hasGit` stays fresh when `.git` changes.
  - `tsconfig.jsonc` now sets both `existing.tsconfig` and `typescript`, and `.eslintrc.mjs` is detected consistently with the doctor legacy-config check.
  - Detection reads most inputs directly, and the registry declares the inputs and keyed detector entries that still have a runtime consumer; the profile cache was removed in a subsequent changeset.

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

- [#198](https://github.com/agustinusnathaniel/xtarter/pull/198) [`66512f1`](https://github.com/agustinusnathaniel/xtarter/commit/66512f139b863769400deaddf3186da5eed3c4e0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove the detection profile cache and compute the profile directly
  - `detectProject()` reads the detection registry inputs and computes a fresh `ProjectProfile` on every invocation; `packages/core/src/detect/cache.ts`, the fingerprint and cache-entry types, and `PROFILE_CACHE_VERSION` are removed.
  - No `.xtarterize/cache/` directory is created; `.xtarterize/` now holds backups, the run manifest, and the skills-install log only.
  - Measured, a warm cache hit (~2.2ms) was slower than direct detection (~1.3ms), so repeat runs are also faster.

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`0e15177`](https://github.com/agustinusnathaniel/xtarter/commit/0e151773c3e90f2b1106e72870c07a3a3d2b5596) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove test-only diff exports and route session reporting through `reportOutcome`
  - `@xtarterize/core` no longer exports the test-only `computeChangeStats` and `computeUnifiedHunks`; diff stats and hunks are reached through `enhanceDiff`, which derives both from a single pass.
  - CLI command outcomes are reported through `CommandSession.reportOutcome`; messages and exit codes are unchanged.

- [#193](https://github.com/agustinusnathaniel/xtarter/pull/193) [`affac6f`](https://github.com/agustinusnathaniel/xtarter/commit/affac6fd8a3d9a6dcbd88b04786ed6a94dfb9f95) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove dead exports and unused internal APIs from the maintained packages
  - Removed the `applyTasks` wrapper from core, so callers compose `planTasks` and `executePlan` directly, and consolidated the duplicate CLI invocation guard into `createInvocationGuard`.
  - Removed the YAML patcher (`mergeYaml`/`parseYaml`) and the filesystem `injectVitePlugin`; `injectVitePluginIntoCode` is the single in-memory entry point.
  - Dropped the unused `js-yaml` dependencies from the patchers package and the bundled CLI, so the `xtarterize` binary no longer inlines them.
  - CLI behavior and generated configurations are unchanged.

- [#191](https://github.com/agustinusnathaniel/xtarter/pull/191) [`a1d2202`](https://github.com/agustinusnathaniel/xtarter/commit/a1d220235423de0b90992716163a8e5fd7d864a3) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Surface apply failures and preserve existing files through the deepened task engine
  - Batch dependency install failures are now reported as apply errors and set a failing exit code instead of only logging to the console.
  - Interactive `add` plans and executes the confirmed selection once, so one run manifest covers the whole operation and `undo` restores all of it.
  - `package.json` changes are patched through the package.json owner, so comments, indentation, key order, and unrelated entries survive apply.
  - Vite plugin tasks carry the real config filepath in their diffs and backups, so `undo` and `restore` cover the actual config file.
  - A project without a Vite config no longer reports an apply error for Vite plugin tasks.

## 1.25.1

### Patch Changes

- [#188](https://github.com/agustinusnathaniel/xtarter/pull/188) [`832c273`](https://github.com/agustinusnathaniel/xtarter/commit/832c2733f91d0c59d81952cbd8e3690a17b3f9b4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Disable production JavaScript source maps to reduce published package size.

## 1.25.0

### Minor Changes

- [#185](https://github.com/agustinusnathaniel/xtarter/pull/185) [`1902457`](https://github.com/agustinusnathaniel/xtarter/commit/19024572866fa04acb6aa88a3eca84f282366320) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - CLIs now fail fast on invalid invocations instead of silently ignoring mistakes. Unknown commands and unknown options exit `1` before anything runs, with a suggested correction when one is close (`Unknown option --jsn for "xtarterize check". Did you mean --json?`). Typos in flags were previously dropped silently by the parser, so commands could run with defaults instead of what was requested.

  Also ships the flags the agent-facing docs already promised but the parser never declared: `-y` aliases for `init`/`sync`/`restore` (`--yes`), and `--json` on `add`.

  `@xtarterize/core` exports the reusable validation helpers (`validateInvocation`, `findUnknownFlags`, `findFirstPositionalIndex`, `suggestSimilar`) so downstream CLIs can share the same contract.

## 1.24.0

### Minor Changes

- [#177](https://github.com/agustinusnathaniel/xtarter/pull/177) [`bc5552e`](https://github.com/agustinusnathaniel/xtarter/commit/bc5552e0c9273b4eba6cab95b1f19f059dcb609a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Enforce file and function size limits via Biome and Oxlint

  Adds 500-line file and 60-line function limits to generated configs. Biome uses skipBlankLines (skipComments unsupported in 2.5.9) while Oxlint uses both skipBlankLines and skipComments. Test files disable function limit. Refactors core apply pipeline, task factories, and CLI commands to comply with new limits.

### Patch Changes

- [#180](https://github.com/agustinusnathaniel/xtarter/pull/180) [`bd98deb`](https://github.com/agustinusnathaniel/xtarter/commit/bd98deb09db09603055874823e6cd4a5ec3a31b7) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Validate query --limit and --threshold inputs

  Fixes silent fallback when passing invalid values like `--limit abc` (previously returned 20 results without warning) or `--threshold 5` (previously clamped to 1). Now validates inputs and exits with an error message for non-numeric, negative, or out-of-range values.

## 1.23.4

### Patch Changes

- [#172](https://github.com/agustinusnathaniel/xtarter/pull/172) [`654b8b9`](https://github.com/agustinusnathaniel/xtarter/commit/654b8b921210bb6877820a91a290e9aa8f765e3d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - perf(add): check task statuses concurrently via resolveTaskStatuses

- [#172](https://github.com/agustinusnathaniel/xtarter/pull/172) [`654b8b9`](https://github.com/agustinusnathaniel/xtarter/commit/654b8b921210bb6877820a91a290e9aa8f765e3d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: keep init --compose output from polluting JSON stdout when --format json is used

- [#175](https://github.com/agustinusnathaniel/xtarter/pull/175) [`00e8cb7`](https://github.com/agustinusnathaniel/xtarter/commit/00e8cb74669d36676f4817880fd5d4147bb27dd0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - perf: collect dryRun diffs concurrently and dedupe resolve timing; refine task-diffs to use Effect for concurrency consistency and eliminate shared mutable state

## 1.23.3

## 1.23.2

### Patch Changes

- [#164](https://github.com/agustinusnathaniel/xtarter/pull/164) [`4a510a6`](https://github.com/agustinusnathaniel/xtarter/commit/4a510a6c5b596a03a797f717db50e8fa78963ae4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: `add --all` JSON output no longer claims success when a task check fails

  When a task's `check()` threw during `add --all --format json` (e.g. a misbehaving plugin task), the command set exit code 1 but still emitted `{"ok": true}` — the JSON `ok` field disagreed with the process exit code. Check failures are now collected into the reported errors, so `ok` is false and the errors array names the failed checks whenever any task check throws.

## 1.23.1

### Patch Changes

- [#158](https://github.com/agustinusnathaniel/xtarter/pull/158) [`8da3e56`](https://github.com/agustinusnathaniel/xtarter/commit/8da3e56f00aeb55ac82d9347ce112c0e475c96c0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Use the Changesets GitHub Action version compatible with Changesets CLI v3 so npm publishing also creates GitHub releases and tags.

## 1.23.0

### Minor Changes

- [#157](https://github.com/agustinusnathaniel/xtarter/pull/157) [`2522f04`](https://github.com/agustinusnathaniel/xtarter/commit/2522f04d302aa4b6f02b4830ded686c0a3909b56) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: persist task selection in `.xtarterizerc`

  `.xtarterizerc` (and the `"xtarterize"` key in `package.json`) now accepts
  `skip` and `only` arrays alongside `plugins`, giving every run a persisted
  default filter:
  - `skip` — task IDs always excluded from runs.
  - `only` — when non-empty, restricts runs to these task IDs; an empty or
    absent list means no restriction.

  CLI flags keep precedence over the config: `--only` replaces the config
  `only` list, while `--skip` extends the config `skip` list. A task listed
  in both `skip` and `only` is excluded (skip wins). Entries are trimmed,
  and empty or non-string entries are dropped. When a selection references
  unknown task IDs, sync/init print a warning — suppressed in quiet and JSON
  mode so stdout stays machine-readable.

- [#155](https://github.com/agustinusnathaniel/xtarter/pull/155) [`af32df5`](https://github.com/agustinusnathaniel/xtarter/commit/af32df5ef8ab52c6e6023bf629908d282572836e) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: emit machine-readable JSON from undo and restore

  `undo` and `restore` now support `--json` (or `--format json`) and emit a
  single machine-readable result payload on stdout instead of human logs:
  - `undo --json` — `{ ok, timestamp, restored, total, files, errors }`, plus
    `removed: <count>` when the run created files that undo deleted (created-by-
    run files have no backup, so removal is the correct pre-run restore).
  - `restore <file> --json` — `{ ok, filepath, restoredFrom, timestamp }`.
  - Error paths stay machine-readable too: missing manifest, no backups found,
    per-file restore failures, and usage errors all emit a JSON payload with
    `ok: false` and an `error` field, and set exit code 1.
  - JSON mode implies quiet and auto-confirms, so stdout carries only the JSON
    document — pipe straight into CI or scripts. The `ok` field agrees with the
    process exit code, matching the contract already shipped for `check`,
    `diff`, `doctor`, `list`, `add`, `init`, and `sync`. Every command in the
    CLI now speaks JSON.
  - `check`, `list`, and `query` now declare the `--json` flag they already
    honored (previously it worked but was invisible in `--help`).

## 1.22.0

### Minor Changes

- [#151](https://github.com/agustinusnathaniel/xtarter/pull/151) [`7fc347e`](https://github.com/agustinusnathaniel/xtarter/commit/7fc347e64542d1a9bc4a9480f41d807c529631dd) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Show task status (new/patch/skip/conflict) in query results

## 1.21.0

## 1.20.1

### Patch Changes

- [#140](https://github.com/agustinusnathaniel/xtarter/pull/140) [`fe69cad`](https://github.com/agustinusnathaniel/xtarter/commit/fe69cad5f2226280f197c213797e8367d60cbf68) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `diff --json` (and `init`/`sync` `--dry-run --json`) now emit a machine-readable payload even when there are no pending changes - previously a fully conformant project printed human text like "No pending changes" on stdout (or nothing at all), breaking the JSON contract for CI consumers. The payload's `ok` field agrees with the exit code, and dry-run failures are surfaced as `summary.failures`.

- [#137](https://github.com/agustinusnathaniel/xtarter/pull/137) [`1733ebf`](https://github.com/agustinusnathaniel/xtarter/commit/1733ebfc11dbee6c044c98a512451960fb43ae57) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `init`, `add`, and `sync` no longer fail with "No package manager auto-detected" when installing dependencies on fresh projects that have `package.json` but no lockfile: the detected package manager (npm fallback) is now passed to dependency installs instead of letting nypm re-run its own detection, which found nothing and threw.

- [#139](https://github.com/agustinusnathaniel/xtarter/pull/139) [`25b6ba8`](https://github.com/agustinusnathaniel/xtarter/commit/25b6ba8ddd60c767fd3844609e66be27ed74341b) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `add`, `init`, and `sync` no longer emit a leading blank line before the JSON payload in `--json`/`--format json` mode - stdout now contains exactly the machine-readable payload, as documented.

- [#141](https://github.com/agustinusnathaniel/xtarter/pull/141) [`ab54037`](https://github.com/agustinusnathaniel/xtarter/commit/ab54037fbb97c4b86db63da0ef557bd01ce87e40) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: use atomic writes for run manifest to prevent corruption on crash, tighten plugin specifier regex to reject `~` in package names, and batch `add --all` task application for faster execution

## 1.20.0

### Minor Changes

- [#135](https://github.com/agustinusnathaniel/xtarter/pull/135) [`7214167`](https://github.com/agustinusnathaniel/xtarter/commit/7214167ee9987356f52cffc33f0dcc539f66cec0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: emit machine-readable JSON from add, init, and sync

  `add`, `init`, and `sync` now support `--json` (or `--format json`) and emit a
  single machine-readable result payload on stdout instead of human logs:
  - `add <task-id> --json` - `{ ok, taskId, status, applied, skipped, errors }`
  - `add --all --json` and `init`/`sync --yes --json` - `{ ok, applied, skipped, errors }`
  - JSON mode implies quiet: stdout carries only the JSON document, so the payload
    can be piped straight into automation (CI, scripts, tooling). Human logs go to
    stderr or are suppressed, and dependency-install output is silenced.
  - The `ok` field agrees with the process exit code (1 on errors), matching the
    exit-code contract introduced for `check`, `diff`, and `doctor`.

### Patch Changes

- [#134](https://github.com/agustinusnathaniel/xtarter/pull/134) [`cad8039`](https://github.com/agustinusnathaniel/xtarter/commit/cad8039bd1119b5b9c28ba53b68b503b41857224) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `add` now supports `--include-conflicts`, mirroring `init`/`sync`. `add --all` and `add <task-id>` can force-apply conflicting tasks, and `add --all` warns when conflicting tasks were skipped so CI runs aren't silently incomplete.

- [#131](https://github.com/agustinusnathaniel/xtarter/pull/131) [`e37d79f`](https://github.com/agustinusnathaniel/xtarter/commit/e37d79fe617668977127afde6119c72cf325caa4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: `add` reports conflicting tasks as not applied instead of claiming success

  When a task's check returned `conflict` (e.g. `ts/strict` on a tsconfig that already
  sets `strict: false`), `add` fell through to the apply step, where `applyTasks`
  silently skipped the conflict (applied=0, errors=0) - the command then logged
  "applied successfully" and exited 0 even though nothing was applied. Now `add`
  detects the conflict up front, warns the user, exits 1, and never touches the
  conflicting file. Interactive mode counts conflicts as skipped instead of applied,
  and `diff` includes conflict diffs so they are visible before adding.

- [#133](https://github.com/agustinusnathaniel/xtarter/pull/133) [`744d831`](https://github.com/agustinusnathaniel/xtarter/commit/744d8315db23a4f779d7bdd25340beaa8e13fb7a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: `sync`/`init` honor `--include-conflicts` in non-interactive (`--yes`/quiet) mode

  `--include-conflicts` was passed through to `applyTasks` in the interactive apply-all and
  select paths, but silently dropped in the `--yes`/quiet path - so
  `xtarterize sync --yes --include-conflicts` (or `init --yes --include-conflicts`) skipped
  every conflicting task despite the flag. Non-interactive mode is exactly where the flag
  matters (CI, scripts), so conflicting tasks are now applied when it is set, consistent
  with the interactive paths.

- [#136](https://github.com/agustinusnathaniel/xtarter/pull/136) [`78449ea`](https://github.com/agustinusnathaniel/xtarter/commit/78449eaef265e54a8b8c3fc3db8fc6aee84f085b) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - `check`, `list`, `diff`, `init`, and `sync` no longer crash when a single task's `check()` throws: the task degrades to `conflict` (with a warning naming the task and error) and the rest of the audit still resolves. Previously one failing task check aborted the entire command with an unhandled `TaskError` and no output.

## 1.19.0

### Minor Changes

- [#127](https://github.com/agustinusnathaniel/xtarter/pull/127) [`e9b776d`](https://github.com/agustinusnathaniel/xtarter/commit/e9b776d95120130fc30654dc6cf4112fa740e504) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: emit GitHub Actions workflow command annotations from check
  - New `--annotations` flag on `check` emits `::error`/`::warning` workflow
    command annotations per non-conformant task and failing diagnostic, so
    conformance failures surface inline on files in GitHub Actions.
  - Auto-enabled when running inside GitHub Actions (`GITHUB_ACTIONS=true`).
  - Annotations are emitted on stderr so `--json` and `--badge -` output stays
    machine-readable.

### Patch Changes

- [#129](https://github.com/agustinusnathaniel/xtarter/pull/129) [`93e3d86`](https://github.com/agustinusnathaniel/xtarter/commit/93e3d86bd1bdfe45d025877b52be953fb9467268) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: keep `check --badge` output from polluting stdout in JSON mode and when writing the badge to stdout
  - `check --badge - --json` no longer interleaves the badge SVG with the JSON payload on stdout - the SVG goes to stderr so the JSON stays parseable.
  - `check --badge <file> --json` no longer lets the "Badge written" success message break the JSON payload.
  - `check --badge -` (human mode) no longer follows the SVG with the human-readable audit on the same stream; the audit routes to stderr so piping the SVG to a file yields clean markup.

- [#130](https://github.com/agustinusnathaniel/xtarter/pull/130) [`ab22fc9`](https://github.com/agustinusnathaniel/xtarter/commit/ab22fc97b2fe6c97d7ad93edb64a864e464c634b) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: `undo` now removes files that a run created instead of failing with "No backup found"

  Previously `undo` only restored files that had a backup, so files newly created by
  `init`/`add`/`sync` (e.g. `biome.json`) were left behind and the command exited 1.
  Now a manifest entry without a backup is treated as a file created by the run and
  is deleted to restore the pre-run state.

## 1.18.0

### Minor Changes

- [#116](https://github.com/agustinusnathaniel/xtarter/pull/116) [`6aea841`](https://github.com/agustinusnathaniel/xtarter/commit/6aea841c1c459a88f57a3ef4253358be5ed3e3e5) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add CI-friendly exit codes to check, diff, and doctor commands
  - check: exits 1 when the project has pending changes or failing diagnostics (was always 0)
  - diff: exits 1 when at least one change is pending, mirroring `git diff --exit-code`
  - doctor: exits 1 when at least one diagnostic fails
  - init/sync --dry-run and other mutating commands: exit 1 on dry-run task failures

## 1.17.3

## 1.17.2

### Patch Changes

- [#104](https://github.com/agustinusnathaniel/xtarter/pull/104) [`0f8e694`](https://github.com/agustinusnathaniel/xtarter/commit/0f8e69444bf6f6623fd2401082c40ca5af6fa8f6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Extract shared helper functions (createSetupSteps, getCompilerOptions, computePackageJsonChanges, computeFileDiffs, resolveProjectLintConfig) to eliminate factory workflow duplication. Simplify create-xtarter-app CLI with reusable helpers. Deduplicate isRecord/isStringRecord type guards. Simplify bundler detection in core.

## 1.17.1

### Patch Changes

- [#90](https://github.com/agustinusnathaniel/xtarter/pull/90) [`c96b053`](https://github.com/agustinusnathaniel/xtarter/commit/c96b053ebc3999393ce7261aefda0423e8110ae6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - update deps to latest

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

## 1.16.4

### Patch Changes

- [#82](https://github.com/agustinusnathaniel/xtarter/pull/82) [`f90c7b4`](https://github.com/agustinusnathaniel/xtarter/commit/f90c7b437a2cb0fd510f16e749495e163ff48361) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Auto-gitignore .xtarterize/ internal artifacts in target projects

## 1.16.3

### Patch Changes

- [#80](https://github.com/agustinusnathaniel/xtarter/pull/80) [`d4dd84b`](https://github.com/agustinusnathaniel/xtarter/commit/d4dd84bbe12732d441e56b261ccff9a381eb2e86) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - ci: optimize pipeline

## 1.16.2

### Patch Changes

- [#78](https://github.com/agustinusnathaniel/xtarter/pull/78) [`f5c701b`](https://github.com/agustinusnathaniel/xtarter/commit/f5c701bd4d29a33b9f168e71334b950183ea034a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix task status resolution not to abort on first failure; surface check/dryRun errors in ApplyResult; fix Node engine version range parsing in doctor

## 1.16.1

### Patch Changes

- [`bf0eddb`](https://github.com/agustinusnathaniel/xtarter/commit/bf0eddbe7b36690c68851ad9dfd5d943b28abc58) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Show package-manager-aware command prefix in query suggestions; fix resolveCwd treating positional args as directory paths; add missing preflight checks and cwd arg forwarding to all subcommands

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

## 1.15.2

### Patch Changes

- [#73](https://github.com/agustinusnathaniel/xtarter/pull/73) [`aec3c0a`](https://github.com/agustinusnathaniel/xtarter/commit/aec3c0a4d289c5984183d738d99727555b84c602) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Refactor task resolution with TaskScope system for monorepo-aware task filtering

  Introduces a `TaskScope` type (`'root' | 'package' | 'both'`) that each task can declare. When running in a monorepo:
  - **Root-scoped tasks** (CI/CD, release tooling, turbo, renovate, editor config, npmrc, gitignore, package scripts) are excluded when running inside a workspace package.
  - **Package-scoped tasks** (tsconfig path aliases, vite-plugin-checker, rollup-plugin-visualizer) are excluded when running from the monorepo root.
  - Tasks without explicit scope (or with `scope: 'both'`) are included everywhere, preserving backward compatibility.

  Also fixes runtime detection so Node.js projects using Vite for build orchestration are correctly identified as `runtime: 'node'` instead of `runtime: 'browser'`.

## 1.15.1

### Patch Changes

- [`3c68470`](https://github.com/agustinusnathaniel/xtarter/commit/3c684707e7b252dfc5da8c1fc4496436efa40331) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: make profile cache write resilient to concurrent cleanup

  The `writeProfileCache` function now re-creates the cache directory before
  rename, preventing ENOENT errors when parallel processes clean up the
  `.xtarterize/cache` directory between steps.

## 1.15.0

### Minor Changes

- [#69](https://github.com/agustinusnathaniel/xtarter/pull/69) [`331efa4`](https://github.com/agustinusnathaniel/xtarter/commit/331efa4b2d94862c8c7d629b4829df5e1150cfe8) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add --yes and --quiet flags to restore command
  - `restore --yes` skips confirmation and selects latest backup automatically
  - `restore --quiet` suppresses verbose output

  feat: add --all flag to add command
  - `add --all` applies all new and patch tasks without interaction

  feat: expose --json flag in doctor command args
  - `doctor --json` now appears in command-level help output

## 1.14.4

### Patch Changes

- [`ec142cb`](https://github.com/agustinusnathaniel/xtarter/commit/ec142cbb6e48297f6b12a4729676f283d8a0537d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: handle package install failures gracefully and fix CI test stability
  - installDependency now catches nypm errors and logs a warning instead of
    throwing, preventing package install failures from blocking config
    modifications
  - doctor --verbose now correctly overrides CI-forced quiet mode
  - Explicit turbo dependencies ensure build outputs exist before tests run
  - Increase test timeouts for slow pnpm installs in CI

## 1.14.3

### Patch Changes

- [`0941ef3`](https://github.com/agustinusnathaniel/xtarter/commit/0941ef3e1dd9a3eb31ba031c201b0d36a33995b4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: correct broken skill references in agent skill catalog
  fix: git hooks now work on npm, yarn, and bun package managers
  fix: engines.node raised to >=24 for clear error on unsupported Node versions
  fix: resolve backup filename collision that could cause silent data loss
  fix: add path traversal validation to backup restore for security hardening
  fix: align Vite plugin dryRun output with apply output for reliable diffs
  fix: improve detection cache fingerprint to detect config file changes

## 1.14.2

### Patch Changes

- [`c637a36`](https://github.com/agustinusnathaniel/xtarter/commit/c637a3686e1c32e5a0cb658c2030201dcb5c32b1) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Edge-case hardening across CLI, core, tasks, and UI layers:
  - **CLI** - try/catch guards on `init`, `sync`, `diff`, `add`, `doctor`, and `restore` prevent crashes from individual task failures; `--skip`/`--only` no longer matches phantom empty-string values; `doctor` uses `Promise.allSettled` for resilient diagnostics
  - **Core** - robust atomic writes with temp file cleanup on failure; schema validation guards against corrupted cache entries; fixed React Native + React co-detection; skipped count now correctly tracks explicit skips from check phase
  - **Tasks** - fixed `this.getScripts` undefined crash in `packageScriptsTask`; `commitMsgHook` accepts a package manager parameter instead of hardcoding pnpm; corrected `check()` status detection for `conflict` vs `new`
  - **UI** - merged multi-diff preserves earlier diffs instead of dropping them; JSON `ok` field reflects actual conformance state; multiselect cancel properly aborts
  - **Documentation** - outdated content refreshed (Node.js minimum bumped to 24, missing CLI flags documented, task applicability corrected, path fixes)

## 1.14.1

### Patch Changes

- [`f805556`](https://github.com/agustinusnathaniel/xtarter/commit/f805556aa43083099883c7561fb72df8592176a6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(add): make taskId positional arg optional

  `xtarterize add` without a task ID now enters interactive mode directly instead of requiring a task ID or empty string.

## 1.14.0

### Minor Changes

- [`7ddedae`](https://github.com/agustinusnathaniel/xtarter/commit/7ddedaeda4360653ba8bb959e2d9a6164741c17d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add undo command, interactive add, and conformance badge
  - `xtarterize undo` reverts the last run by restoring all backed-up files in one command
  - `xtarterize add` without a task ID shows a grouped multi-select menu for interactive task selection
  - `xtarterize check --badge <path>` generates an SVG conformance badge
  - Add RunManifest type and writeRunManifest/readRunManifest/listAllBackups to core backup module

## 1.13.11

### Patch Changes

- [#53](https://github.com/agustinusnathaniel/xtarter/pull/53) [`e6ee639`](https://github.com/agustinusnathaniel/xtarter/commit/e6ee639237787260dd13616bc45c0482851e5437) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: add per-command timing instrumentation

  Adds timing measurement for each phase of command execution (detection,
  resolution, apply) with per-task breakdown available via the new `--timing`
  global flag. Timing summary is displayed at the end of every command in
  terminal output, and included in JSON output for `--json` mode.

## 1.13.10

## 1.13.9

## 1.13.8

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

## 1.13.6

### Patch Changes

- [`e65b98c`](https://github.com/agustinusnathaniel/xtarter/commit/e65b98c57b3a640365d867befb0e551769841b70) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Remove redundant default values from biome.json and .oxfmtrc.json templates (formatter.enabled, linter.enabled, semicolons, trailingComma, etc.)

  Add type-safe config interfaces: generated Configuration type from @biomejs/biome schema, upstream OxlintConfig/OxlintEnv types, and local OxfmtConfig type

  Switch commitlint.config.ts output from JSDoc @type to import type { UserConfig }

## 1.13.5

### Patch Changes

- [`8dca764`](https://github.com/agustinusnathaniel/xtarter/commit/8dca764cb467e5efe14c130c446c43830469ac9a) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(tasks): add -y flag for agent skills install

## 1.13.4

## 1.13.3

## 1.13.2

### Patch Changes

- [`746caae`](https://github.com/agustinusnathaniel/xtarter/commit/746caae9d39aa967318639418b90a684170b8047) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix: read version from package.json via ^ alias instead of hardcoding

## 1.13.1

### Patch Changes

- [`f1069d6`](https://github.com/agustinusnathaniel/xtarter/commit/f1069d6bea26aabece3ed030303642e1d3f14693) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: enrich oxlint and biome config templates with additional lint rules

  Add non-recommended rules mapped from typical ESLint configs:
  - Oxlint: max-params, eqeqeq, prefer-const, no-var, prefer-template, no-shadow, consistent-type-definitions, array-type, react rules, vitest overrides, unicorn relaxations, import rules
  - Biome: noExcessiveCognitiveComplexity, useMaxParams, useConsistentTypeDefinitions, useConsistentTestIt overrides

## 1.13.0

### Patch Changes

- [`813b1ea`](https://github.com/agustinusnathaniel/xtarter/commit/813b1eadecb75ba42d92b34911d968a072bbaaf6) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor(diff-display): use unified diff format for all dry-run output

  Consolidates three separate renderers (full-file, hunk, semantic) into a single unified diff format (`renderHunkDiff`) for consistent git-style patch output across new, modified, and JSON files in `--dryRun` and `diff` commands.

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

### Minor Changes

- [`e68ae84`](https://github.com/agustinusnathaniel/xtarter/commit/e68ae84a8dc673547e39bd86a887a6836927b9c7) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - enhance diff/dry-run output with hunks, stats, and semantic JSON diffing
  - Add `DiffHunk`, `ChangeStats`, `SemanticEntry` types and optional fields on `FileDiff`
  - Add `computeChangeStats`, `computeUnifiedHunks`, `computeSemanticJsonDiff`, `enhanceDiff` core utilities
  - Add `--format` flag to `init`, `sync`, `diff`, and `add` commands (`terminal` | `json`)
  - Terminal output now shows `+N -M` change stats per file, `@@` hunk headers, and key-level semantic diffs for JSON files
  - JSON output includes structured hunks, stats, and semantic data for AI-agent consumption

## 1.9.0

## 1.8.0

### Minor Changes

- [`03231fa`](https://github.com/agustinusnathaniel/xtarter/commit/03231fa33b95f17143a7d78093c8d7cf9614e602) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Enhanced `doctor` command with grouped output (Environment, Tools, Project, Configuration), environment and project health checks, installed tool version display, and `--verbose` flag for system information.

## 1.7.0

## 1.6.1

### Patch Changes

- [`acc82f8`](https://github.com/agustinusnathaniel/xtarter/commit/acc82f8b2f1f1ee2695ac85b92b03ef5cb9d1a72) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Internal refactoring: extract shared utilities, reorganize module structure, move deepEqual to @xtarterize/core, and rename apps/cli to apps/xtarterize.

## 1.6.0

### Minor Changes

- [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Improve script merging and task architecture
  - Enhance script merging logic with better conflict resolution
  - Improve task architecture for better maintainability
  - Add tests for scripts and codegen tasks
  - Update apply logic to not include conflicts by default unless explicitly requested

### Patch Changes

- [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Update .gitignore
  - Add missing ignore patterns for better monorepo hygiene

- [`82e1d9f`](https://github.com/agustinusnathaniel/xtarterize/commit/82e1d9f24fd223a8f3c15c0b516c89fe5537c105) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Refactor CLI run-command to extract seams
  - Extract god-function seams into smaller, focused functions
  - Improve code organization in `apps/cli/src/commands/run-command.ts`
  - Update init and sync commands for consistency

## 1.5.0

### Minor Changes

- [`b9d0bc6`](https://github.com/agustinusnathaniel/xtarterize/commit/b9d0bc6569bc1b653e755e1454b389c0b78d340b) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - adds a new `doctor` command with human and JSON diagnostics output, expands machine-readable JSON output support across auditing commands, and refactors CLI command internals to share preflight/runtime/spinner utilities.

  Core detection and reliability were improved by making backup index writes atomic/resilient and by improving monorepo detection for workspace package directories. Task internals were also refactored by splitting large factory helpers into smaller modules while preserving behavior.

### Patch Changes

- [`658c504`](https://github.com/agustinusnathaniel/xtarterize/commit/658c50470e462b958f0bcbc6a0eaeb92ed15acd0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Refactor internal architecture by deepening module seams in project detection and task execution.
  - modularize core detection into focused adapters (framework, bundler, router, styling, package manager, monorepo)
  - centralize JSON config mutation flow in shared task helpers
  - consolidate agent task behavior behind a dedicated agent module seam

  These changes improve maintainability, testability, and consistency without changing end-user CLI behavior.

## 1.4.4

### Patch Changes

- [`522509e`](https://github.com/agustinusnathaniel/xtarterize/commit/522509e8a70327d7b8c618b804ac7a4390538be7) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Fix skills being incorrectly marked as installed when their folder is empty, causing batch installs to skip them.

## 1.4.3

### Patch Changes

- [`fb47341`](https://github.com/agustinusnathaniel/xtarterize/commit/fb47341064dd28c4d24286edccd6b60a0e767791) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - Batch skill installations by source repository to avoid redundant `npx` invocations. Skills from the same source (e.g. `expo/skills` with 8 skills) are now grouped into a single command with multiple `--skill` flags, reducing repo cloning from N times to 1 per unique source.

## 1.4.2

### Patch Changes

- [`d74c677`](https://github.com/agustinusnathaniel/xtarterize/commit/d74c677de59f9a446318fd9b61c7106a385d41a4) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - refactor: add antd, heroui, chakra-ui agent skills check

## 1.4.1

## 1.4.0

### Minor Changes

- [`52511f0`](https://github.com/agustinusnathaniel/xtarterize/commit/52511f048510f2bfdd81afccd97545eb69d1264d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: add pnpm workspace catalog for centralized dependency versions

  feat(tasks): add editorconfig, npmrc, nvmrc, lint-staged, and git hooks tasks

  refactor(factory): add depCondition option and dynamic filepath support to PackageJsonTask

### Patch Changes

- [`52511f0`](https://github.com/agustinusnathaniel/xtarterize/commit/52511f048510f2bfdd81afccd97545eb69d1264d) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(tasks): exclude .agents and .claude dirs from Biome file includes

  fix(tasks): make knip task applicable to all projects with format-aware config

  fix(tasks): replace non-null assertions with type-safe depName guards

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

## 1.2.1

### Patch Changes

- [`d561f32`](https://github.com/agustinusnathaniel/xtarterize/commit/d561f325a596cb7dd026a894d83296d13c3e5eec) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - fix(tasks): inherit stdio in skills-install for visible progress

## 1.2.0

### Minor Changes

- [`ccd9287`](https://github.com/agustinusnathaniel/xtarterize/commit/ccd9287afd967ed1ea0ef0c64b4a4a468e95b550) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - feat: merge duplicate JSON file diffs in CLI output

  The `diff` command and `init --dry-run` now group multiple task diffs targeting the same JSON file into a single unified diff. Previously, independent tasks like `ts/incremental`, `ts/paths`, and `ts/strict` each produced a separate `FileDiff` for `tsconfig.json`, resulting in overlapping and confusing output.

  Now, diffs are grouped by `filepath` and merged using `patchJson` so the user sees the complete intended state of each file in one view.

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

## 1.1.1

### Patch Changes

- [`04b6ce4`](https://github.com/agustinusnathaniel/xtarterize/commit/04b6ce4126dca549992b12f15913b71d740d50ef) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - extract plop templates to .hbs files

## 1.1.0

### Minor Changes

- [`e230c41`](https://github.com/agustinusnathaniel/xtarterize/commit/e230c411c4b04cfdd942bc5d3f1d89f2e289e02c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - adds automatic agent skills installation based on your stack, fixes the --cwd flag to actually work, renders the conformance plan and dry-run output as proper tables, and improves framework-aware config generation across Biome, Plop, and CI workflows.

## 1.0.1

### Patch Changes

- [`13b4eb7`](https://github.com/agustinusnathaniel/xtarterize/commit/13b4eb78fcd7b57525c3605fc7b68682bb0250d0) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - polishing and ironing

## 1.0.0

### Major Changes

- [`09cfc08`](https://github.com/agustinusnathaniel/xtarterize/commit/09cfc08ed19b6a7246acb8e0320ae50fb270f57c) Thanks [@agustinusnathaniel](https://github.com/agustinusnathaniel)! - 1.0 Release
