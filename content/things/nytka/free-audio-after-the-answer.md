---
type: decision
date: "2026-12-15"
choice: "The phone frees audio only after the server accepts it"
over: "Deleting a chunk once it has been sent"
cost: "A live chunk has no second copy, so the rule cannot cover it"
status: standing
story: "nytka-custody"
---
A timeout or a dead network leaves the chunk in the queue. The pendant's copy goes only as far as the server has accepted.
