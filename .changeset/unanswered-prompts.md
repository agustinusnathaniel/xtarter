---
"xtarterize": patch
"create-xtarter-app": patch
---

Fix prompts that get no answer, as in a Docker build or cron job, exiting `0` after doing nothing. If input ends before the answer, the command now exits `1` and says which flags skip the question. Answers piped in still work.
