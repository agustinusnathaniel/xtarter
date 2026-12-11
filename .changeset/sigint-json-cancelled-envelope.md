---
"xtarterize": patch
---

Fix SIGINT in JSON mode emitting empty stdout: `runCliProgram` now prints a single machine-readable cancelled envelope (`{cancelled: true, errors: [], message: 'Cancelled', ok: false}`, matching the prompt-cancel reporter shape) before exiting 0. Terminal SIGINT behavior is unchanged.
