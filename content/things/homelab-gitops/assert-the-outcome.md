---
type: decision
date: "2026-07-28"
choice: "A deploy checks the outcome, not the step"
over: "Trusting that every step exited with success"
cost: "A deploy is not finished until the live site answers"
status: standing
story: "silent-deploys"
---
It asks the site for its pages and fails if one is missing. That would have caught all three bugs I found.
