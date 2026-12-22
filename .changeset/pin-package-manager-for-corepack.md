---
"xtarterize": patch
---

Fix every `pnpm` and `yarn` command failing after `init` with "expected a semver version" on Corepack 0.35 and older, which Node 24 shipped with. `quality/package-engines` now also sets `packageManager` to the installed version when it adds `devEngines.packageManager`. If an earlier run left you with this error, add the field yourself, for example `"packageManager": "pnpm@12.30.1"`, or update Corepack.
