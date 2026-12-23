---
type: decision
date: "2026-12-22"
choice: "Read only the lines a change adds"
over: "Checking the whole repository on every run"
cost: "An old problem stays until someone touches its line"
status: standing
story: "agent-checks-added-lines"
---
Old code never blocks new work, so an agent can start using it in a repository that already has problems.
