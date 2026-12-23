---
type: decision
date: "2026-09-29"
choice: "Allow-lists at the proxy"
over: "A default-deny firewall on the host"
cost: "The port stays open, and every route has to carry its own list"
status: standing
story: "dns-is-not-access-control"
---
A firewall means listing every port across a hundred-odd containers, and one mistake locks me out. A proxy rule covers one route and reverts in seconds.
