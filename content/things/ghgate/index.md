---
question: "Can an agent use GitHub without holding my token?"
---
The README calls this version v0 and tags v0.1.0 and v0.1.1. The Go tests run against a fake upstream; the live check, scripts/e2e.sh, needs a real token. The admin listener has no authentication, so it belongs on a private network. There is no disk cache, no per-client budget, no webhook-fed state and no dashboard.
