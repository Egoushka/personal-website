---
type: decision
date: "2026-12-22"
choice: "Keep state in memory and read the config once"
over: "A store that survives a restart"
cost: "A restart to change anything, and it drops the approvals still waiting"
status: standing
story: "switchboard-front-door"
---
Nothing outlives a restart except the logs and the metrics.
