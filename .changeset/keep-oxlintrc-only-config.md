---
"xtarterize": patch
---

Fix `init` and `sync` breaking lint in projects that have an `.oxlintrc.json` or `.oxfmtrc.json`, such as new Vite apps. They added an `oxlint.config.ts` or `oxfmt.config.ts` beside it, and Oxlint and Oxfmt refuse to run with both. The existing file is now kept as the only config. If an earlier run left you with both, delete the one you don't want.
