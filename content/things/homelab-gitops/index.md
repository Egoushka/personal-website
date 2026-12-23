---
question: "Can one repository run the whole box?"
headline:
  from: "live:containers"
  unit: "containers on one box"
  fallback:
    value: "186"
    read: "2026-12-23"
bench: true
---
One dedicated server runs all of it, and the repository holds one directory per stack. Secrets are encrypted in git. The box has been rebuilt from this repository once already.
