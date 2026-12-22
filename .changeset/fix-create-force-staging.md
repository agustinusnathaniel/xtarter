---
"create-xtarter-app": patch
---

Fix `--force` deleting an existing directory before the template download, so a wrong `--ref` or a network error left it empty or gone, including the current directory with `.`. Existing files are now replaced only after the download succeeds, and the directory itself is kept. Calling `scaffoldProject` directly on a non-empty directory now requires `force: true`.
