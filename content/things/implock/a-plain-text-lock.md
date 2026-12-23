---
type: decision
date: "2026-11-27"
choice: "A plain-text lock file"
over: "Generated .cs files in the project"
cost: "You read the bodies in a lock file, away from where the method lives"
status: standing
story: "implock"
---
The lock is deterministic, so a diff shows exactly which body changed.
