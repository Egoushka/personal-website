---
paths:
  - "content/docs/**"
  - "docs/project-docs.md"
  - "lib/doc*"
  - "lib/docs.ts"
  - "components/DocView.tsx"
  - "components/docs/**"
  - "scripts/docs.mjs"
  - "lib/agent-docs.mjs"
  - "lib/doc-set.mjs"
  - "scripts/agent-files.mjs"
  - "app/docs/**"
---

## Docs

A project's docs are written in **its own repository** and copied here at a commit
([ADR 0006](docs/adr/0006-docs-are-written-where-the-code-is.md)): `content/docs/<project>/`
holds the copy, `content/docs/sources.json` says from where. Never edit the copy — change
the docs in the tool's repo, then `npm run docs:pull`. What that directory must look like
is [docs/project-docs.md](docs/project-docs.md): flat, `.md` only; `title` (≤ 48),
`description` (≤ 160), a unique integer `order`, an optional `section` from the closed
list in `lib/doc-check.mjs` (Get started, Guides, Concepts, Reference, Project), and
`cyrillic` once a page has Cyrillic; `index.md` first, no `# heading`. The rules live in
`lib/doc-check.mjs`, shared by `npm run validate` and `npm run docs:check`.
The site renders them as a docs site (`components/DocView.tsx`): the sidebar groups
pages by section, Previous/Next follow it, and `/docs/` lists every project with docs.
GitHub's `> [!NOTE]` alert syntax renders as a callout (`lib/callouts.mjs`), a fence
takes a `title="…"`, and `##`/`###` fill "On this page". Relative links to other pages
stay on the site; links to other repo files go to GitHub at the pinned commit
(`lib/doc-links.mjs`). Tables go through `lib/tables.ts`: each sits in a focusable
scroll region, and one with a cell over 60 characters is a "text table" that stacks
into labelled cards below 700px. A "Status" column of works / partial / not yet gets a
shape (● ◐ ○) as well as the word.

**Every public, non-archived product owes a doc set** (`lib/doc-set.mjs`): an overview
(`index.md`), `quickstart.md` (install and first run), `configuration.md` or `reference.md`,
and `troubleshooting.md`. `npm run validate` and `docs:check` fail on a missing page; a
waiver goes in `content/docs/doc-set-waivers.json` with an issue reference, and a waiver
whose page now exists fails too. A new public repo is a `projects` entry in `lib/site.ts`
plus a `docs:pull` source; an archived one sets `archived` and owes nothing.

**What agents read** is generated after `next build` by `npm run agent`
(`scripts/agent-files.mjs`, pure functions in `lib/agent-docs.mjs`): `/llms.txt`,
`/llms-full.txt`, a per-product `docs/llms-full.txt`, and a `.md` beside every docs page,
post and project dossier (`/projects/<slug>.md`, `thingMarkdown`). Caddy serves them and negotiates `Accept: text/markdown` on the HTML URL
(`no-store`, `Vary: Accept`); `check-build` fails when a sitemap page has no `.md` or
`llms.txt` omits a page or product. `/robots.txt` is a route handler so it can carry
`Content-Signal`; after a deploy, read the live file: Cloudflare may prepend its own block.
