---
"xtarterize": patch
---

Fix Biome rejecting its own config after `init` on a new Next.js app. create-next-app pins a Biome older than the one Ultracite needs, so adding Ultracite now also updates Biome. `@types/node` is likewise updated when Vitest is added, because npm refused to install anything for such an app. If an earlier run left Biome reporting unknown keys, run `npm install -D @biomejs/biome@latest`, or the same with your package manager.
