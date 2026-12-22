---
"xtarterize": patch
---

Fix `init` exiting `1` in new React apps because agent skills it installs had moved to other repositories. `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, and `fixing-motion-performance` now come from `ibelick/skills`, `vue-best-practices` from `vuejs-ai/skills`, and `tsdown` from `rolldown/tsdown`. `mobile-app-shell` is now `expo-app-foundations`, and the retired `webhook-integration` and `release-notes` are gone. When one repository fails, the skills from the others are still installed.
