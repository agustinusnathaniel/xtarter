---
"xtarterize": patch
---

Fix the invocation guard so unknown-option and unknown-command errors seal to the JSON envelope (`{ok: false, error, errors}`) on stdout when `--json` or `--format json` is present, mirroring every other JSON-mode failure path; the human stderr lines and exit code are unchanged, and terminal invocations are byte-identical. `create-xtarter-app` is unaffected (opt-in resolver).
