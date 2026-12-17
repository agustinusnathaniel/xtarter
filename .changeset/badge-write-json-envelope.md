---
"xtarterize": patch
---

Seal badge-write failures in `check --badge <path>`: a `fs.writeFile` rejection (e.g. nonexistent directory) previously escaped as a raw node error dump with empty stdout, breaking `JSON.parse(stdout)` consumers. The failure now goes through the standard `reportCommandFailure` envelope (`{badgePath, error, errors, ok: false}` single-line JSON on stdout in JSON mode; one-line `logError` in terminal mode), exit code 1, and the audit summary no longer renders after the failed write. The `--badge -` stdout path is unchanged.
