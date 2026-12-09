# The knowledge base is generated from public data, and a page is indexed only when it holds unique data

Status: accepted, 2026-12-09 (owner ask, 2026-12-08: a large reference layer on the topics he works on, findable on Google, no model writing prose). The full design is [the spec](../specs/2026-12-08-knowledge-base.md); this records the decisions the first implementation PR makes.

## Decision

- Pages are produced from vendored public data, never from model prose. The data is copied into `content/kb/<set>/` at one pinned commit by `npm run kb:pull`; `npm run kb:verify` (CI) re-derives every file's sha256 and every page's last-modified date from the source repo's history, so a hand edit or a stale copy fails.
- A page is indexable only when it carries data no sibling page carries: a verdict of Full or FormatOnly, at least one piece of evidence (cited source, known gap, native support, a revision beyond the first), and an evidence fingerprint no other page shares. Every other page is `noindex` and left out of the sitemap. The count is derived from the data on each run, never typed.
- A set is switched on per kind in `content/kb/rollout.json`, one batch at a time; a second batch needs an `extend` line in `content/kb/rollout.log` (KB-09). `KB_SETS` overrides the list for one build, and an empty value builds without any set.
- The build budget is a rule over two builds on the same machine (`npm run kb:budget`), with every limit read off the baseline build: no typed seconds or bytes.
- Public-repo guard: `content/kb` and the built pages are scanned for home paths, a `work/` segment, private IP addresses, key shapes and the owner's `.private-terms`. The data is public in its source repo; the scan stops a leak into this one.
- The checks live in `scripts/kb-checks.mjs` and run inside `npm run check`. Page-level checks are pending while `app/kb` does not exist and are enforced once it does; `KB_STRICT=1` forces them red now.

## Cost accepted

- The vendored copy duplicates files that live in the Attest repo, and a pull is a deliberate act with a diff to review.
- Most identifier types are indexable (derived from the pinned data), but a large share of leaves share a fingerprint with a sibling and stay `noindex`: the site publishes them for people and keeps them away from Google until they hold something of their own.
- Blame-derived dates need a history-bearing clone, so `kb:pull` and `kb:verify` need the network. The build itself stays offline.
- Page templates, the sitemap entries and the Google index-rate check are not part of this decision; they follow in their own PRs.
