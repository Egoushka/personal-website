<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/banner-dark.svg">
  <img alt="hrabovskyi.online: The source of hrabovskyi.online, my portfolio and blog: a static Next.js site that I test, deploy and host myself." src=".github/readme/banner-light.svg" width="100%">
</picture>

<p>
  <a href="https://github.com/Egoushka/personal-website/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Egoushka/personal-website/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licence: Apache-2.0" src="https://img.shields.io/badge/licence-Apache--2.0-5f5a51"></a>
</p>

The source of hrabovskyi.online, my portfolio and blog: a static Next.js site that I test, deploy and host myself.

<!-- readme:status:start -->
**Active**. I work on it this month.
<!-- readme:status:end -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/home-dark.png">
  <img alt="The home page of hrabovskyi.online: the headline, a short intro, contact buttons and three project cards" src="docs/img/home-light.png" width="100%">
</picture>

## Why

I wanted one place that says what I build and shows the evidence: posts where every figure has a source, project
pages whose numbers the build computes, and docs for my tools copied from their own repositories. Hosted blog
platforms and templates give me a theme and a CMS (content management system); they don't check claims, and they
ship JavaScript to every page. So the site is plain HTML built from Markdown and data in this repository, and the
checks that keep it honest run before every merge.

## What it does

- **Writing.** Posts in Markdown, each of a fixed kind (finding, incident, build, note), with charts and diagrams
  drawn at build time. RSS, Atom and JSON feeds.
- **Projects, CV, skills and a career timeline**, all rendered from one data file, `lib/site.ts`.
- **Docs for my tools**, written in each tool's repository and copied here at a pinned commit.
- **Search** with [Pagefind](https://pagefind.app), a static index built after the site; no search server.
- **A live panel** on the home page: aggregate numbers from my server, read from a `/status.json` that a cron job
  writes there. The page is complete without it.
- **Gates before every deploy**: content validation, type check, unit tests, assertions over the built files,
  HTTP header and redirect tests against the real web server config, browser and accessibility tests, a link check.

Not here: a CMS, a Node server in production. The analytics are self-hosted [Waymark](https://github.com/Egoushka/waymark),
proxied first-party from `/track.js` and `/api/track`; its only cookie is a visitor id that a click on "Remember me"
sets ([ADR 0013](docs/adr/0013-visitor-cookie-is-opt-in.md)). Drafts are kept out of
the repository because it is public.

## Quick start

Needs Node.js 22 and npm. The first command set is what CI runs before any deploy.

```bash
git clone https://github.com/Egoushka/personal-website.git && cd personal-website
npm ci
npm run validate && npm run typecheck && npm test
npm run build && npm run check
npm run dev    # http://localhost:3000
```

`npm run serve:prod` (needs Docker) serves the build behind the production Caddy config with its real headers,
redirects and 404 pages; search works only there. [Develop](docs/how-to/develop.md) covers every command.

## How it works

```mermaid
flowchart LR
  md[Markdown posts and site data] --> build[next build, static export]
  build --> idx[Pagefind index]
  idx --> ci[GitHub Actions: gates]
  ci --> rel[GitHub release with the build]
  box[My server] -- pulls every 2 min --> rel
  box --> caddy[Caddy web server]
  caddy --> edge[Cloudflare]
  edge --> reader[Reader]
  cron[Cron on the server] --> status[status.json]
  status --> caddy
```

Next.js builds every page to static HTML (`output: "export"`), so production has no Node runtime: redirects,
headers and the content security policy live in [deploy/Caddyfile](deploy/Caddyfile). A push to `main` runs the
gates and publishes the build as a GitHub release. My server pulls that release, checks its hash and installs it;
nothing pushes into the server, and it has no deploy key for this repository. The workflow then waits until the
live site names the new commit and tests it again.

The invariant: every page is true without JavaScript. The client components (`"use client"`, listed with their reasons in
[the rule file](.claude/rules/client-components.md)) only filter, enhance or add live
figures, and the static HTML holds the full content. [Deploy and hosting](docs/explanation/deploy.md) follows a
commit to the live site.

## Numbers

| | Value | Source |
|---|---|---|
| Published posts | 13 | `content/posts/` |
| Projects with docs on the site | 10 | `content/docs/sources.json` |
| Architecture decisions recorded | 13 | [docs/adr/](docs/adr/) |
| Unit test files | 30 | `tests/*.test.ts` |
| Files with `"use client"` | 26 | `grep -rl '"use client"' components lib app` |

## Docs

- [Develop](docs/how-to/develop.md): stack, commands, project layout, adding a post
- [Deploy and hosting](docs/explanation/deploy.md): the deploy pipeline, Cloudflare, `/status.json`, prelive
- [The post framework](docs/writing/README.md): kinds, skeletons, the evidence pack
- [Project docs contract](docs/project-docs.md): what a tool's docs must look like to be copied here
- [Design brief](docs/DESIGN-BRIEF.md) · [Comments backend](docs/comments-backend.md) ·
  [SMTP setup](docs/SETUP-SMTP.md) · [Search Console setup](docs/SETUP-SEARCH-CONSOLE.md)
- [Architecture decisions](docs/adr/)

## Help and feedback

A bug, a wrong figure or a broken link on the site: [open an issue](https://github.com/Egoushka/personal-website/issues/new/choose).
Questions and ideas go to [Discussions](https://github.com/Egoushka/personal-website/discussions). A security
problem: see [SECURITY.md](SECURITY.md).

## License

The code is Apache-2.0 ([LICENSE](LICENSE)). The written content (`content/posts/`, `content/methods/`) is CC BY 4.0
([LICENSE-CC-BY-4.0](LICENSE-CC-BY-4.0)). The personal content in `lib/site.ts` and the images are all rights
reserved; the tool docs keep their repositories' licenses. Details: [NOTICE](NOTICE).

<!-- readme:footer:start -->
---

<sub>Made by [Yehor Hrabovskyi](https://hrabovskyi.online) · Code [Apache-2.0](LICENSE), writing [CC BY 4.0](LICENSE-CC-BY-4.0).</sub>
<!-- readme:footer:end -->
