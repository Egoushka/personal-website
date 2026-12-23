---
paths:
  - "app/**"
  - "components/**"
  - "lib/site.ts"
  - "lib/dates.ts"
  - "lib/metadata.ts"
  - "lib/readings.ts"
  - "lib/layout.ts"
  - "lib/icons.ts"
  - "scripts/readings.mjs"
  - "tests/**"
---

## Where things live

- **`<Shell current?>`** ([Shell.tsx](components/Shell.tsx)) wraps every page: header and
  footer outside the one `<main id="main">`; `width="wide"` for the docs. Nav:
  **Things, Field notes, Shop, Partner, Docs, About, Journey** (`SECTIONS` in
  [Nav.tsx](components/Nav.tsx)); stories (`/writing/`) are in the footer and linked from Field notes, and light no section.
  Every page's metadata comes from
  `pageMetadata()` ([lib/metadata.ts](lib/metadata.ts)); posts and projects pass
  `ownCard: true` to keep their own `opengraph-image`. Every `<Link>` but the primary nav
  and the home CTA sets `prefetch={false}`: prefetch fetched other routes' payloads on
  every scroll of a list.
- **Content is data** in [lib/site.ts](lib/site.ts): projects, jobs, skills, uses,
  `site.timezone`, optional `site.engagement`. `Project.writeup` names a published post
  (validated).
- **Things** ([lib/things.ts](lib/things.ts), ADR 0015): a project's question, headline,
  bench pick and "Where it stands" are `content/things/<slug>/index.md`, not
  `lib/site.ts`. `getBench()` feeds home: a lane per
  thread with every project in it, `bench: true` (exactly three) in front. The order in a
  lane is the key order of `PROJECT_THREAD` ([lib/project-threads.ts](lib/project-threads.ts)),
  and the first front piece of the first lane is the one in hand.
  `lastChange()` takes the changelog and the live document as arguments and never uses a
  private project's commits. Build time only: it reads files.
- **Home** ([components/bench/](components/bench/)) is server-rendered HTML and CSS only: `.pick`,
  `.piece` and `.hand` are siblings, three per thing, and the checked radio shows its hand.
  A hand prints a source as plain text, so the first Tab from a piece reaches its dossier.
  A figure on home belongs to a thing or a product (`npm run check`, WB-1 and WB-4).
- **A private project has a dossier page and nothing else**: no `/projects/<slug>.md`, no line in
  `llms.txt` (`dossierProjects()`, check A-05). Caddy answers `Accept: text/markdown` for it with the page.
- **Dossiers** (`/projects/<slug>/`): [components/thing/](components/thing/) draws the header,
  the answer and one `AtomSection` per kind; method pages use the same section. A section
  with nothing in it is not rendered. The headline's row is in Answer today and not in Proofs
  (a proof atom keeps its `<li>`, anchor and date there: WB-2, WB-3). Every proof and figure shows its source.
- **Dates**: `Job.start`/`Job.end` are `"YYYY-MM"`, end inclusive, `null` = present.
  [lib/dates.ts](lib/dates.ts) is the only parser; add helpers there. Absolute dates
  only — no "N days ago".
- **Readings are computed** ([lib/readings.ts](lib/readings.ts), ADR 0002). A figure the
  build cannot count names its source (`Project.readings`), and its `ref` when that is a
  file in a public repository (`npm run readings`). Nothing renders its own staleness.
- **JSON-LD** ([JsonLd.tsx](components/JsonLd.tsx)): every graph carries the Person
  (`@id …/#person`); `knowsAbout` comes from `skills` in `lib/site.ts`. Feeds carry full
  HTML bodies with absolute links.
- `/status.json` is written on the box by cron (homelab-gitops);
  `tests/fixtures/status.json` is a complete document for local runs.
