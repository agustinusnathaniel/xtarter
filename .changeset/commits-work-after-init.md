---
"xtarterize": patch
---

Fix every commit failing after `init` in new Vite, Next.js, and ESLint projects.

- Oxlint projects now also get Oxfmt, which the generated scripts and pre-commit hook need. In an existing project, run `xtarterize add lint/oxfmt`.
- ESLint and Prettier projects no longer get a lint-staged config that runs Biome. If you have one, change `.lintstagedrc.json` to run your own tools.
- The commit wizard hook called a script that did not exist and stopped commits made outside a terminal. It now opens only for a plain `git commit` in a terminal. `xtarterize sync` replaces the old hook if you have not edited it.
