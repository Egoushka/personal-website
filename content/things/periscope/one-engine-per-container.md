---
type: decision
date: "2026-12-22"
choice: "One engine per container, behind an exit proxy"
over: "Letting an engine reach the network on its own"
cost: "UDP does not pass the proxy, so it needs host firewall rules"
status: standing
story: "periscope-shared-browser"
---
The proxy resolves the host, refuses non-public addresses and connects only to the one it checked.
