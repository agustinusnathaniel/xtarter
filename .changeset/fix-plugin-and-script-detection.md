---
"xtarterize": patch
---

Fix two detection bugs that could skip needed setup or add duplicates. A Vite config that only mentions a plugin name in a comment, or in a similar identifier, no longer counts as already having that plugin, so the plugin is added. A script run through a package runner, such as `npx biome check`, is now recognised as the same as `biome check .`, so no duplicate script is added beside it.
