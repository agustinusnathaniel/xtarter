---
"create-xtarter-app": patch
---

Fix `--json` printing the package manager's install output on stdout before the result, which broke scripts that parse it. Install output now goes to stderr, with and without `--json`.
