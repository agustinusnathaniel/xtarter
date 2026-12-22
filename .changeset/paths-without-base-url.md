---
"xtarterize": patch
---

Fix `ts/paths` breaking `tsc` in projects on TypeScript 7, which removed `baseUrl`. The `@/*` alias is now added without it, and an existing alias without `baseUrl` no longer shows as a conflict. If an earlier run added `"baseUrl": "."` to your `tsconfig.json`, delete that line when you move to TypeScript 7.
