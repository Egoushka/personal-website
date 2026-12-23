---
question: "Does a checked orchestrator beat one plain agent session?"
headline:
  from: "proof:blind-rerun"
  figure: "0.556"
  unit: "blind score, against 0.444 for a plain session"
bench: true
---
0.19.38, before 1.0. It runs from the CLI, over HTTP and over MCP, and the code preset edits a clone, runs the repository's tests in a sandbox and returns a branch. Driven sessions, one draft pull request each, run on my box; a shared profile keeps them off.
