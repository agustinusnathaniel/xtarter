---
"create-xtarter-app": patch
---

Fix `--json` without `--yes` printing prompts on stdout and waiting for answers. It now exits `1` before creating anything and names the missing options: project name, `--template`, `--pm`, and `--clean` or `--no-clean`. Git is initialized unless you pass `--no-git`.
