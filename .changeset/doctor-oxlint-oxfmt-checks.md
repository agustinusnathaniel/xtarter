---
"xtarterize": patch
---

`doctor` now checks Oxlint and Oxfmt installation when they are declared in `package.json`. Previously the tools group silently skipped the default Vite+ lint stack, so a project missing `oxlint` or `oxfmt` got no diagnostic where `doctor` should report one.
