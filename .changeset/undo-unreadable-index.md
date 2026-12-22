---
"xtarterize": patch
---

Fix `undo` deleting files when the backup index is damaged. An unreadable `.xtarterize/backups/.index.json` was treated as "no backup exists", so `undo` removed files it should have restored and reported success. `undo` and `restore` now leave the files alone, name the damaged index, and exit 1.
