import { getSpanDays, inWords } from "./posts";
import type { TopicSlug } from "./topics";
import type { TermLang } from "./lang";

/**
 * How long the deploy shipped nothing, read from that post's `spanDays`. The prose
 * below names the stretch in several places; none of them types the number.
 */
const silentDays = getSpanDays("silent-deploys");

/**
 * The live origin. Everything absolute on this site is built from it —
 * canonicals, JSON-LD `@id`s, the sitemap, both feeds, the OG cards, and the
 * URL each post's comment thread is keyed by.
 */
const PRODUCTION_URL = "https://hrabovskyi.online";

/**
 * Overridden at BUILD time by prelive, never at runtime — a static export has
 * no runtime env, and `SITE_URL` is read here exactly once so a second copy of
 * the site cannot claim production's addresses.
 *
 * It is not cosmetic. Remark42 keys a thread by the page's URL, so a prelive
 * build carrying the production URL would post test comments straight into the
 * live thread for that post.
 */
const siteUrl = process.env.SITE_URL ?? PRODUCTION_URL;

/** True on any build that is not aimed at the live origin. */
export const isPrelive = siteUrl !== PRODUCTION_URL;

export const site = {
  name: "Yehor Hrabovskyi",
  /** The greeting. First thing on the page, and the register everything else matches. */
  greeting: "Hey — I'm Yehor.",
  domain: "hrabovskyi.online",
  url: siteUrl,
  role: "Backend-first .NET developer",
  /**
   * One line under the greeting, and the home page's h1. The proof row under it
   * carries the specifics, and they are checkable, which a paragraph is not.
   */
  intro: "I write .NET backends and fix the ones that fail quietly.",
  description:
    "Backend services in .NET and ASP.NET Core, a homelab on one dedicated box in Warsaw, and writing about the parts that went wrong.",
  locale: "en_US",
  location: "Kyiv, Ukraine",
  /** Kyiv's offset, winter and summer. Printed beside the location on /about/. */
  timezone: "UTC+2/+3",
  /**
   * What I can be hired for, in one line: scope, never rates or capacity.
   * Empty renders nothing. Only I write this; it is never inferred.
   */
  engagement:
    "If you are building something and want a backend person on it — integrations, parsers, data pipelines or CLI tools on .NET — email me what it is.",
  email: "egorgrabovskij@gmail.com",
  github: "https://github.com/Egoushka",
  githubHandle: "Egoushka",
  linkedin: "https://www.linkedin.com/in/yehor-hrabovskyi",
  linkedinHandle: "yehor-hrabovskyi",
};

/**
 * Feed autodiscovery links. Next.js replaces the whole `alternates` object when a
 * page defines one, so `pageMetadata()` (lib/metadata.ts) puts these back beside
 * every page's canonical. Build page metadata through it and they cannot go
 * missing.
 */
export const feedTypes = {
  "application/rss+xml": [{ url: "/feed.xml", title: `${site.name} — RSS` }],
  "application/atom+xml": [{ url: "/atom.xml", title: `${site.name} — Atom` }],
  "application/feed+json": [{ url: "/feed.json", title: `${site.name} — JSON Feed` }],
};

/**
 * Everywhere else I am, listed under "Working with me" on /about/.
 *
 * Only accounts that exist and that I actually post to. A row for a dormant
 * Twitter account is worse than no row: it sends someone to a dead profile with
 * my name on it. Add one when there is something behind it.
 */
export const links: { label: string; href: string; handle: string; note: string }[] = [
  {
    label: "GitHub",
    href: site.github,
    handle: `@${site.githubHandle}`,
    note: "Where most of what I build lives now: chargehand, Attest, Chronicle and the MCP servers. The homelab repo stays private.",
  },
  {
    label: "LinkedIn",
    href: site.linkedin,
    handle: `in/${site.linkedinHandle}`,
    note: "The work history, and where recruiters usually find me.",
  },
  {
    label: "Email",
    href: `mailto:${site.email}`,
    handle: site.email,
    note: "The fastest way to reach me. I do read it.",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/everlasting_sunshrine/",
    handle: "@everlasting_sunshrine",
    note: "The half of my life that is not a terminal.",
  },
  {
    label: "NuGet",
    href: "https://www.nuget.org/profiles/red_tar",
    handle: "red_tar",
    note: "Where Attest is published. The one thing here that fails in public when I get it wrong.",
  },
  {
    label: "RSS",
    href: "/feed.xml",
    handle: "/feed.xml",
    note: "Atom and JSON Feed are there too, if you prefer them.",
  },
];

/**
 * The proof row: what sits directly under the hero.
 *
 * The only test each entry has to pass is that a stranger can check it in
 * under a minute. That is why Attest links to somewhere that is not this site —
 * a claim I host myself is not evidence — and why the day job carries no link:
 * it is the one thing here nobody can verify from outside, so it is stated
 * plainly and not dressed up.
 *
 * Where the figures come from, since the page cannot compute them: **87
 * countries** is one validator per country in github.com/Egoushka/attest, and
 * **197 defects** is the count in the package description on NuGet. Both are on
 * the other end of the links in this row.
 *
 * An entry with `post` has no label of its own: the home page prints that
 * post's `spanDays`, read from its frontmatter at build, and links to it. The
 * figure and the sentence beside it are about the same post by construction,
 * and the build fails if that post or its span is missing.
 */
export const proof: {
  label?: string;
  text: string;
  links: { label: string; href: string }[];
  /** Slug of a published post whose `spanDays` is this entry's figure. */
  post?: string;
}[] = [
  {
    label: "Attest",
    text:
      "Validates national ID, tax ID, VAT and postal codes for 87 countries, against the rule each country publishes. A fork of CountryValidator with 197 of its defects fixed, published on NuGet.",
    links: [
      { label: "the repo", href: "https://github.com/Egoushka/attest" },
      { label: "on NuGet", href: "https://www.nuget.org/packages/Attest" },
    ],
  },
  {
    label: "Day job",
    text:
      ".NET on a European crypto brokerage platform: trade and payment flows, reconciliation, third-party integrations.",
    links: [],
  },
  {
    post: "silent-deploys",
    text: "A deployment that reported success while shipping nothing. Found, explained, fixed.",
    links: [],
  },
];

/**
 * One measured fact about a project. `source` says where it came from — always.
 * `ref` is that source as a file at a commit, when it is one in a public
 * repository: `owner/repo@<sha>:path`, optionally `#L12` or `#L12-40`.
 * `npm run readings` finds the value's numbers in it (docs/writing/README.md).
 */
export type Reading = { label: string; value: string; source: string; ref?: string };

export type Project = {
  /** The URL segment. Lowercase kebab-case, and it never changes once published. */
  slug: string;
  name: string;
  /** Where it stands today, in one word. Nothing here is called "finished". */
  status: "running" | "paused" | "building";
  /**
   * What it is written in, and what shape it is. Two fields rather than one
   * string with a separator baked into it: the separator is a rendering
   * decision, and it changed once already.
   */
  lang: string;
  shape: string;
  /**
   * Must be a PUBLIC URL. `*.lab.hrabovskyi.online` is a tailnet-only namespace
   * (100.64/10), so a Forgejo link there is a dead link for every visitor. Leave
   * this empty rather than emit one — the templates omit the link when it is.
   */
  href: string;
  /**
   * Public or private. Its own field rather than inferred from an empty `href`:
   * "no link" and "private" are different states, and a reader who finds a
   * project with nothing to click should be told which one it is.
   */
  visibility: "public" | "private";
  /**
   * Its published packages, linked from the project page. This site is the one
   * place Google crawls that can point at them; nuget.org pages with no inbound
   * link were not indexed.
   */
  packages?: { name: string; href: string }[];
  /**
   * What it is actually built with, read out of the repository rather than
   * remembered. Free strings on purpose: this is not the closed topic
   * vocabulary, because "Dapper" and "Testcontainers" are facts about one
   * project and will never be a hub page.
   */
  tech: string[];
  /**
   * Where it has got to, when the project has declared stages. One line, and
   * it must name what does NOT exist yet — that is the half a reader cannot
   * check and the half that makes the rest believable.
   */
  phase?: string;
  /** One line. This is what the homepage and the index show. */
  summary: string;
  /**
   * The day the repository was archived, when it was: an archived product owes
   * no docs set (lib/doc-set.mjs) and nobody is told to install it.
   */
  archived?: string;
  /** The full account, on the project's own page. */
  description: string;
  /**
   * The language of each Cyrillic term in `description`, which the project page
   * marks with `lang` (components/Lang.tsx). Per term, because one sentence can
   * name a Ukrainian identifier beside two Russian ones. `npm run check` fails on
   * a Cyrillic word that renders unmarked.
   */
  cyrillic?: Readonly<Record<string, TermLang>>;
  /** One line, for the CV. A four-line bullet on paper does not get read. */
  resumeLine?: string;
  /**
   * Prints on the CV: the one anyone can install, and the one with the best
   * measurement behind it. The rest are one click away and would cost a second
   * sheet of A4 — this is the last lever in the one-page cut order, and it is
   * spent.
   */
  print?: boolean;
  /**
   * True for a project built for one user — me. The home page groups these
   * under their own label, because "a library 400 other people installed" and
   * "an app on my own phone" are not the same kind of evidence and putting
   * them in one list quietly averages the first down to the second.
   */
  side?: boolean;
  /** Slug of the published post in content/posts/ that is this project's write-up. */
  writeup?: string;
  /**
   * Listed on the home page, beside the installable projects, while `status` is
   * "running". The home list is headed "still running", so a featured project
   * that pauses drops off it rather than making the heading false.
   */
  featured?: boolean;
  topics: TopicSlug[];
  readings: Reading[];
};

/**
 * Attest is first because it is the only one that other people run; chargehand
 * is second because it is built for them to, and says in its readings that one
 * person does so far. The rest carry `side: true` and are grouped under their own
 * label rather than listed as their equals.
 *
 * Every number below was read out of the repo it describes, not estimated, and
 * every reading names where it came from. If a claim here can't be checked
 * against a source, it doesn't belong: unverified project copy has already had
 * to be corrected on this site three times.
 */
export const projects: Project[] = [
  {
    slug: "attest",
    writeup: "attest",
    // The terms its release notes quote (/changelog/attest/): country identifiers and a test string in no language.
    cyrillic: {
      "ИНН": "ru",
      "РНОКПП": "uk",
      "ЄДРПОУ": "uk",
      "ІПН": "uk",
      "МК": "mk",
      "В": "be",
      "Н": "be",
      "Р": "be",
      "С": "be",
      "ЖЖЖЖЖЖЖ": "und",
    },
    print: true,
    name: "Attest",
    status: "running",
    lang: "C#", shape: "library",
    href: "https://github.com/Egoushka/attest",
    visibility: "public",
    packages: [
      { name: "Attest", href: "https://www.nuget.org/packages/Attest" },
      { name: "Attest.DataAnnotations", href: "https://www.nuget.org/packages/Attest.DataAnnotations" },
    ],
    tech: ["C#", ".NET Standard", "xUnit", "GitHub Actions", "NuGet"],
    summary:
      "Validates national ID, tax ID, VAT and postal codes for 87 countries, against the rule each country publishes rather than a regex someone guessed.",
    description:
      "A .NET library that validates national identification numbers, tax numbers, VAT codes and postal codes for 87 countries. It started as a fork of CountryValidator and the fork is the point: the original had the right shape and the wrong answers, and 197 defects in it are fixed here — checksums that accepted invalid numbers, formats that rejected valid ones, countries whose rule had changed since the code was written. Every country has its own test file, so a claim about Poland is a test about Poland rather than a line in a README. It is on NuGet, which makes it the only thing I have built that fails in public when I get it wrong.",
    resumeLine:
      "Published .NET validation library covering national ID, tax, VAT and postal codes for 87 countries; a fork of CountryValidator with 197 of its defects fixed.",
    topics: ["dotnet"],
    readings: [
      { label: "Countries", value: "87", source: "one validator per country in the repo, each with its own test file", ref: "Egoushka/attest@ff0e530:Attest/Attest.csproj#L5" },
      { label: "Defects fixed", value: "197", source: "counted against the upstream project; stated on the NuGet package page", ref: "Egoushka/attest@ff0e530:Attest/Attest.csproj#L5" },
      { label: "Published", value: "nuget.org/packages/Attest", source: "public package, Apache-2.0" },
    ],
  },
  {
    slug: "chargehand",
    writeup: "chargehand-blind-test",
    visibility: "public",
    tech: ["C#", ".NET 10", "ASP.NET Core", "MCP", "Claude Code", "OpenCode", "OpenTelemetry", "Langfuse", "xUnit", "Docker"],
    phase:
      "0.19.38, before 1.0. It runs from the CLI, over HTTP and over MCP, and the code preset edits a clone, runs the repository's tests in a sandbox and returns a branch. Driven sessions, one draft pull request each, run on my box; a shared profile keeps them off.",
    status: "running",
    name: "chargehand",
    lang: "C#", shape: "orchestrator",
    href: "https://github.com/Egoushka/chargehand",
    packages: [
      { name: "Chargehand", href: "https://www.nuget.org/packages/Chargehand" },
      { name: "Chargehand.Contracts", href: "https://www.nuget.org/packages/Chargehand.Contracts" },
    ],
    summary:
      "Runs a question about a codebase on coding agents and returns an answer whose every citation is checked against a pinned commit.",
    description:
      "An orchestrator for coding agents. A program that calls an agent gets prose back and has nothing to check it against; chargehand turns the request into a typed task, runs it on Claude Code or OpenCode sessions reading the repository at a pinned commit, and returns a result contract in which every claim carries its evidence — a file at that commit, a diff, a session message or an input the caller sent. A resolver checks that each citation resolves at that commit, and a claim whose evidence does not resolve is moved to open questions instead of being reported. A result can be signed and verified offline. Checking that the cited text supports the claim is planned, not built. Budgets, retries and the task graph live in code rather than in a prompt. It is measured before it is believed, and the measurements are not flattering: the first version lost a blind comparison to a plain agent session, 0.333 to 0.667. A prompt fix won it back at 28% more cost, until an ablation moved that cost onto how much the preset told it to read, and the gap closed. Splitting a question across parallel agents cost 1.53× for a score of 0.967 against 0.950, so the decision record now limits splits to questions one session cannot cover; the intake prompt does not do that yet. Prompt CI, which gates prompt changes on paired evals, let both deliberately planted regressions through; once its score learned to count missing claims it caught one of them, and the other still passes.",
    resumeLine:
      "Orchestrator for coding agents in .NET 10: typed tasks run on Claude Code or OpenCode at a pinned commit, every citation checked against the commit before it is returned; CLI, HTTP and MCP; benchmarked blind against a plain agent session.",
    topics: ["dotnet", "architecture", "mcp"],
    readings: [
      { label: "Releases", value: "79 tagged, 0.1.0 → 0.19.38", source: "git tags and CHANGELOG.md, 2026-09-27 to 12-02" },
      { label: "Against a plain session", value: "0.333 → 0.556 blind", source: "phase 3 exit and its rerun, model-judged blind; docs/benchmarks.md", ref: "Egoushka/chargehand@b566890:docs/benchmarks.md#L104-130" },
      { label: "Splitting", value: "1.53× the cost for 0.967 vs 0.950", source: "phase 4 exit; ADR 0017 limits splits because of it", ref: "Egoushka/chargehand@b566890:docs/adr/0017-split-runs-forked-siblings-and-merge.md#L48" },
      { label: "Decisions", value: "103 ADRs", source: "docs/adr at 94898a7, 0001 to 0104" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "chronicle",
    writeup: "chronicle",
    featured: true,
    print: true,
    side: true,
    visibility: "public",
    tech: ["Python", "FastAPI", "Postgres", "pgvector", "MCP", "BGE-M3", "ONNX Runtime", "pymorphy3", "Docker"],
    name: "Chronicle",
    status: "paused",
    lang: "Python", shape: "event store",
    href: "https://github.com/Egoushka/chronicle",
    summary:
      "Makes seven and a half years of chat history searchable by an assistant, by refusing to index the 65% of it that says “ok”.",
    description:
      "A personal event store that makes seven and a half years of chat history searchable by an assistant. I measured the archive before touching it rather than guessing at it, and the measurement is the whole story: 681,331 messages across 487 chats, of which 65% are under twenty characters. My previous setup embedded every one of them, so roughly 442,000 vectors stood for “ок”, “+1” and “да” — crowding out the 1.5% that carry an actual proposition. Chronicle groups events into segments using a time gap fitted per conversation, which turns 685,401 events into 51,044 segments and improves retrieval at the same time. It serves the result over MCP, so the assistant queries it directly — and the first version of that query path was 45× slower than it had to be, because a CTE hid the full-text index from the planner. It is scored against the obvious alternative, grep, on questions written from memory: the first run lost, 48.2% to 62.8%; the recall fixes brought it level at 63.5%; on 71 questions, with grep’s keywords held to the question’s own words, it found 71.1% against grep’s 54.2%, or 68.4% if grep may use the answer’s words; and once the segment size was measured instead of assumed, and the archive rebuilt at 15 events a segment rather than 30, it finds 75.4%.",
    cyrillic: { "ок": "ru", "да": "ru" },
    resumeLine:
      "Event store over a 681k-message archive. Aggregates events into segments before indexing — 13.4× fewer units, 75.4% against grep’s 54.2% on 71 of its owner’s questions — served over MCP.",
    topics: ["python", "retrieval", "mcp"],
    readings: [
      { label: "Archive", value: "681,331 messages · 487 chats", source: "counted, not sampled, before any embedding ran", ref: "Egoushka/chronicle@741dbb1:README.md#L16" },
      { label: "Noise", value: "65% under 20 characters", source: "same pass over the same archive", ref: "Egoushka/chronicle@741dbb1:README.md#L20" },
      { label: "Index", value: "13.4× fewer units", source: "685,401 events into 51,044 segments, measured on the reference deployment", ref: "Egoushka/chronicle@741dbb1:README.md#L30-31" },
      { label: "Against grep", value: "75.4% vs 54.2%", source: "make eval, 71 questions, 2026-09-29, grep’s keywords the question’s own words, after the archive was rebuilt at 15 events a segment; chronicle CHANGELOG 0.4.0. Before the rebuild it was 71.1% (0.3.0); the first 37-question run ended at 63.5% against grep’s 62.8%", ref: "Egoushka/chronicle@37ea771:CHANGELOG.md#L86" },
      { label: "Retrieval", value: "5,694 → 120–255 ms", source: "hybrid_search, measured before and after the CTE that hid the FTS index; from the project notes, not re-run 2026-12-02" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "synapse",
    writeup: "synapse",
    featured: true,
    side: true,
    visibility: "private",
    tech: ["Python", "FastAPI", "Postgres", "Hindsight", "LiteLLM", "Docker"],
    phase:
      "Parked on 2026-11-25. Hindsight now keeps only what I said, so there is no stale-claim queue to review. The containers are gone and the database is kept. Until then, apply was deliberately not scheduled and every scope shipped closed.",
    status: "paused",
    name: "Synapse",
    lang: "Python", shape: "control plane",
    href: "",
    summary:
      "Decides what my assistant’s memory should stop believing — 5,357 stored claims, not one of which had ever been marked wrong.",
    description:
      "A memory control plane. It stores no knowledge of its own: it governs claims held in other systems — Hindsight first — deciding which are still true, which have been superseded and which should stop being recalled, so dropping its database loses decisions rather than knowledge. The census that started it is the argument for it: 5,357 claims, every one marked valid, 97% asserted exactly once and never corroborated, 99.8% older than thirty days, in a backend that has the columns to mark a memory wrong and had never written to one. Five rules are database CHECK constraints rather than application code, because the failure this exists to fix is policy written as prose that the engine quietly ignores — identity claims are never auto-superseded, a closed scope cannot be opened by editing policy, anything a model judged waits for a human, a flagged finding never reaches a backend, and nothing is ever destroyed. While it ran, one claim was retired, then reversed through the UI, then re-applied, with all four events in the ledger.",
    resumeLine:
      "Memory control plane in Python over 5.4k agent-memory claims: nightly classification and grounding while it ran, five invariants enforced as database constraints, every model-judged change human-gated.",
    topics: ["python", "architecture", "retrieval", "postgres"],
    readings: [
      { label: "Claims governed", value: "5,357", source: "first census of the live backend, 2026-09-22" },
      { label: "Ever marked wrong", value: "0, before this", source: "the backend’s own state column: valid=5,357" },
      { label: "Nightly model bill", value: "$0.237 → $0.092, projected, while it ran", source: "the whole nightly bill at its limits, not a measured night: a cheap classifier with a Claude Haiku second opinion; ADR 0004" },
      { label: "Applied automatically", value: "0", source: "every scope ships closed; findings wait as proposals" },
    ],
  },
  {
    slug: "baseline",
    side: true,
    visibility: "private",
    tech: ["Flutter", "Dart", "Drift", "SQLite"],
    phase:
      "The Android home-screen widget ships. Encrypted storage and multi-device sync are written on a branch and not merged. No product change since July 2026; I use it as a notebook.",
    name: "Baseline",
    status: "paused",
    lang: "Flutter", shape: "instrument",
    href: "",
    summary:
      "Tracks how you've changed since last time, and breaks the line rather than pretend a week-old comparison still holds.",
    description:
      "A self-observation app that records perceived change — where you are compared to the mark before — and never an absolute mood, score or emoji. The first mark is the baseline; every later one is placed relative to its predecessor. What makes it worth building is what it refuses to do: after a seven-day gap the line visibly breaks rather than pretending the comparison still holds, an uncertain placement is stored as a fuzzy point instead of being laundered into false precision, and there is no global scale at all, because a chain of subjective deltas is a random walk. It measures shape and rhythm, and it says so on screen, in the place where a product would have put a number.",
    resumeLine:
      "Flutter app tracking perceived change rather than absolute mood; breaks the line after a 7-day gap rather than implying precision the data lacks.",
    topics: ["flutter"],
    readings: [
      { label: "Break", value: "7-day gap", source: "the threshold in the app's source" },
      { label: "Scale", value: "none, deliberately", source: "there is no global score to read" },
      { label: "Tests", value: "71 test cases on master", source: "counted with git grep over test( and testWidgets( on 2026-12-02; not run" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "oura-platform",
    writeup: "oura-platform",
    side: true,
    visibility: "public",
    tech: ["C#", ".NET", "Postgres", "TimescaleDB", "Dapper", "DbUp", "Serilog", "Grafana", "OAuth", "xUnit", "Testcontainers"],
    phase:
      "Stages 1, 2 and 4 of 8. Ingestion, three Grafana dashboards, the calendar and tag importers and an MCP server over the warehouse all run. Stage 3’s webhooks are skipped deliberately; the bedroom sensors, the chest strap and the glucose curve (5–8) do not exist.",
    status: "building",
    name: "Oura Platform",
    lang: "C#", shape: "health warehouse",
    href: "https://github.com/Egoushka/oura-platform",
    summary:
      "Pulls Oura Ring data into a database I own, so it can be joined against everything Oura will never see.",
    description:
      "A self-hosted health warehouse. Oura's own app will show you last night's sleep; it will never show you last night's sleep against the meetings in the calendar, the training load, the CO₂ in the bedroom or the glucose curve, because it does not have any of those. This pulls the ring's data out over OAuth into Postgres with TimescaleDB, on the same box as everything else, where SQL and Grafana can ask questions across all of it. Three small services, one database, no Kubernetes. Stages 1, 2 and 4 of 8 are done — ingestion, three dashboards the Oura app cannot draw, the calendar and tag importers that put meetings beside sleep, and an MCP server so the assistant reads the warehouse directly. Stage 3’s webhooks are skipped on purpose rather than pending: they are a latency optimisation on a pipeline that already works, and the night’s data lands mid-morning either way. What is missing is the other half of every question — the room, the chest strap, the glucose curve.",
    resumeLine:
      "Self-hosted health warehouse in .NET: OAuth ingestion of wearable data into Postgres/TimescaleDB on a single box, joined against calendar and environment data.",
    topics: ["dotnet", "postgres", "self-hosting", "mcp"],
    readings: [
      { label: "Stage", value: "1, 2 and 4 of 8", source: "the staged plan in the repo (docs/guide/status.md); 3 is skipped deliberately, 5–8 are unbuilt; v0.4.0 runs on my box" },
      { label: "Storage", value: "Postgres + TimescaleDB", source: "hypertables, on the same box as the rest of the lab" },
      { label: "Read path", value: "Grafana + MCP", source: "three provisioned dashboards and an MCP server over the same database" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "oura-mcp-app",
    side: true,
    visibility: "public",
    tech: ["TypeScript", "MCP Apps", "Express", "Vite", "Postgres"],
    phase:
      "One tool and one chart. It runs on the box beside the warehouse, reachable only over the tailnet, with no login of its own.",
    status: "running",
    name: "Oura MCP App",
    lang: "TypeScript", shape: "MCP app",
    href: "https://github.com/Egoushka/oura-mcp-app",
    summary:
      "Answers a question about my sleep with a chart rather than a paragraph, rendered inside whichever assistant asked.",
    description:
      "An MCP App over the Oura Platform warehouse. One tool, oura_trend, reads eight columns of the daily table — sleep, readiness and activity scores, HRV, resting heart rate, temperature deviation, SpO₂ and steps — and returns the series and an interactive chart together. Hosts that implement MCP Apps render the chart inline and let you change metric and range without another model turn, because the app calls the tool itself over the host bridge rather than asking the model to; hosts that do not still get a useful text summary out of the same call. The database user is read-only and the column names come from a fixed map rather than from tool input, because a tool the model can aim is a tool an injected instruction can aim.",
    topics: ["typescript", "postgres", "mcp"],
    readings: [
      { label: "Surface", value: "1 tool, 8 metrics", source: "the server’s registration; three ranges, one chart resource" },
      { label: "UI", value: "one inlined HTML file", source: "Vite single-file build — the host fetches exactly one resource" },
      { label: "Database access", value: "read-only, fixed column map", source: "db.ts; no tool input reaches the SQL" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "homelab-gitops",
    writeup: "homelab",
    featured: true,
    side: true,
    visibility: "private",
    tech: ["Docker Compose", "Traefik", "SOPS", "age", "Tailscale", "Headscale", "Caddy", "Grafana", "Python", "Shell"],
    status: "running",
    name: "Homelab GitOps",
    lang: "Compose", shape: "infrastructure",
    href: "",
    summary:
      "Every stack on the box, one directory each, with the secrets encrypted in the repository rather than living on the machine.",
    description:
      `The whole homelab as a git repository: one directory per Docker Compose stack, secrets committed as SOPS+age encrypted files with the plaintext gitignored, and Traefik at the edge deciding what the internet is allowed to reach. The point of doing it this way is falsifiable — if the box disappeared, this repository is what would rebuild it, and the only way to know that is that it has had to. It is also the reason the writing on this site exists: the deploy that shipped nothing for ${inWords(silentDays)} days was found because the state of the machine is supposed to be reconstructable from here, and for ${inWords(silentDays)} days it was not.`,
    resumeLine:
      "Single-box homelab defined entirely in git: Compose stacks per service, SOPS+age encrypted secrets, Traefik edge, rebuildable from the repository.",
    topics: ["self-hosting", "infrastructure", "docker", "sops"],
    readings: [
      { label: "Host", value: "one OVH RISE-3 in Warsaw, 24 cores, 64 GB", source: "homelab bootstrap/hosts/nickel.vars and the node exporter; it replaced a Hetzner VPS" },
      { label: "Secrets", value: "encrypted in git", source: "*.enc committed, plaintext gitignored — checkable in the tree" },
      { label: "Stacks", value: "91, one directory each", source: "the README count, generated from the stacks/ tree so it cannot drift" },
    ],
  },
  {
    slug: "trader",
    side: true,
    visibility: "private",
    tech: ["Python", "nautilus_trader", "ccxt", "polars", "DuckDB", "Parquet"],
    phase:
      "Archived on 2026-09-23. Eight hypotheses registered and none survived: the cross-asset book passed its in-sample gate, failed its pre-registered criterion, and added −0.021 Sharpe over holding its components. Forward paper trading ran one session before it was stopped; no live order was ever sent. The hourly collector still runs.",
    status: "paused",
    name: "Trader",
    lang: "Python", shape: "backtesting",
    href: "",
    summary:
      "A systematic crypto trading system whose result is eight pre-registered hypotheses, none of which survived, and no order ever placed.",
    description:
      "Trend following and funding-carry capture on crypto perpetuals, built in the order that makes the answer trustworthy rather than the order that gets to a chart fastest: hypotheses pre-registered before the data was touched, a conservative cost model every strategy has to route through, a second-source reconciliation against another exchange, and Deflated Sharpe and PBO reporting on top of walk-forward selection. The gate is that at least one candidate survives all of it. Across eight hypotheses none has — the known-bad control is correctly rejected at Sharpe −0.43 and PBO 0.82, and the cross-asset book passed its in-sample gate, failed its pre-registered criterion, and added −0.021 Sharpe over holding its components. The best strategy lost to equal-weight buy and hold, Sharpe 0.821 against 0.842, so nothing here beats holding the assets. The search is closed, the collectors keep running, and the reopening conditions are written down. A backtest that finds an edge on the first try has usually found a bug, and the expensive version of that lesson is paid for with real money.",
    resumeLine:
      "Systematic trading research in Python: pre-registered hypotheses, conservative cost model, cross-exchange reconciliation, walk-forward with Deflated Sharpe/PBO. Eight hypotheses tested, none survived, no capital ever at risk.",
    topics: ["python", "architecture"],
    readings: [
      { label: "State", value: "archived 2026-09-23", source: "the repository README" },
      { label: "Hypotheses", value: "8 registered, 0 survived", source: "the research log, which records the failures too" },
      { label: "Capital at risk", value: "none", source: "testnet only; there are no live orders" },
    ],
  },
  {
    slug: "switchboard",
    side: true,
    visibility: "public",
    tech: ["Python", "MCP", "agentgateway", "JMESPath", "Prometheus", "Telegram Bot API", "Docker"],
    status: "running",
    name: "switchboard",
    lang: "Python", shape: "MCP front door",
    href: "https://github.com/Egoushka/switchboard",
    summary:
      "Shows an agent five tools instead of hundreds, and makes every one that writes wait for a tap on my phone. Measured: 82.9% fewer tokens on 10 recorded tasks.",
    description:
      "One MCP front door to every tool behind my gateway. An agent connected to all of them reads hundreds of tool definitions before it reads the task; through switchboard it sees five meta-tools (search, describe, read, write, more) plus run(code), a code mode that chains calls in one step, and looks up the one it needs. MIT licensed, v1.2.0. `switchboard measure` reads your MCP client config and prints what its tools cost an agent before it does anything, against the same tools behind switchboard. Whether a tool reads or writes is decided by config, never by the tool's own description of itself: a server with no entry is all write, and a destructive hint always forces write. Every write waits for Approve or Deny from a Telegram bot that shows every argument, with zero-width and bidi characters printed as visible escapes, because an approval prompt that can hide text is not an approval. Approvals are single-use, bound to exactly the arguments shown, denied on timeout and refused when Telegram cannot be reached. Results are trimmed before the model sees them: nulls dropped, an optional JMESPath query applied, the first page capped at 6k characters.",
    topics: ["python", "mcp", "self-hosting"],
    readings: [
      { label: "Tools an agent sees", value: "5, instead of hundreds", source: "one MCP app per scope; the README" },
      { label: "Writes", value: "approved per call, single-use", source: "Telegram, 50 s default, denied on timeout or outage" },
      { label: "First page", value: "6k characters at most", source: "the result trimmer", ref: "Egoushka/switchboard@36fb488:README.md#L13" },
      { label: "Tokens", value: "82.9% fewer, 10 recorded tasks", source: "switchboard benchmark; the scripts mirror the recorded calls, they are not live agent runs" },
      { label: "Version, licence", value: "v1.2.0, MIT", source: "the repository release and LICENSE" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "devbox-mcp",
    side: true,
    visibility: "public",
    tech: ["JavaScript", "Node.js", "MCP", "Express", "zod", "Docker", "docker-socket-proxy", "SonarQube"],
    status: "paused",
    name: "devbox-mcp",
    lang: "JavaScript", shape: "MCP server",
    href: "https://github.com/Egoushka/devbox-mcp",
    archived: "2026-09-23",
    summary:
      "Let an assistant run a project's real test suite and a SonarQube scan without handing it a shell or the Docker socket. Archived 2026-11-01: nothing called it after the migration check on 2026-10-31.",
    description:
      "An MCP server that runs a project's own test suite — dotnet, npm or pytest — in a throwaway container with the repository mounted read-only, and a SonarQube scan against the same checkout. The design is mostly about what it is not given. A mounted Docker socket is root on the host, so it talks to a docker-socket-proxy that allows creating and starting containers and pulling images, with exec, networks and volumes switched off. It accepts only a project name its own listing returned, which is the whole defence against a prompt-injected path. Its README says in as many words that this narrows the damage a compromised instance can do and is not a sandbox. SonarQube was set to stop after twenty idle minutes, so a scan woke it first; a cold start measured 33 seconds.",
    topics: ["mcp", "docker"],
    readings: [
      { label: "Toolchains", value: "dotnet, npm, pytest", source: "detected per project by list_projects" },
      { label: "Repository mount", value: "read-only", source: "the run_tests container spec; scratch space is a tmpfs" },
      { label: "Docker access", value: "a scoped proxy, not the socket", source: "no exec, no networks, no volumes" },
      { label: "SonarQube cold start", value: "33 s", source: "measured when sonar_scan learned to wake it, 2026-09-29", ref: "Egoushka/devbox-mcp@7b24b30:src/index.js#L27" },
    ],
  },
  {
    slug: "agent-skills",
    side: true,
    visibility: "public",
    tech: ["Agent Skills", "Python", "MCP", "GitHub Actions", "GitHub Pages"],
    status: "running",
    name: "agent-skills",
    lang: "Markdown", shape: "skills hub",
    href: "https://github.com/Egoushka/agent-skills",
    summary:
      "Agent skills for Claude Code, OpenCode and Codex, each upstream one pinned to a commit and each showing what it costs in context.",
    description:
      "A curated set of agent skills — my own and upstream ones I have read — that installs into Claude Code, OpenCode, Codex and anything else that reads SKILL.md. It treats skills the way a lockfile treats packages, because that is what they are: instructions and scripts handed to an agent that runs with my permissions. Every vendored skill is pinned to a commit, CI fails if it differs from upstream at that commit, plus its recorded local patch, by a single byte, and upstream changes arrive only as pull requests whose review report flags changed allowed-tools, new scripts, new URLs and edited descriptions, since a description decides when a skill fires. The catalog prints what each skill costs: all 44 together take about 4.9k tokens of every session, and nine have bodies over the 5,000-token guideline.",
    topics: ["mcp", "python"],
    readings: [
      { label: "Skills", value: "44", source: "the catalog the README generates from the skills themselves", ref: "Egoushka/agent-skills@4ee5262:README.md#L76" },
      { label: "Always loaded", value: "≈4.9k tokens", source: "names and descriptions, estimated at characters ÷ 4", ref: "Egoushka/agent-skills@4ee5262:README.md#L76" },
      { label: "Vendored skills", value: "byte-identical to a pinned commit", source: "make verify, which CI runs" },
    ],
  },
  {
    slug: "x402-mcp-dotnet",
    side: true,
    visibility: "public",
    tech: ["C#", ".NET 10", "ASP.NET Core", "MCP", "x402", "USDC", "xUnit"],
    phase:
      "Runs end to end against a mock facilitator. No real payment has settled and there has been no mainnet run; only a fixed price per call exists. Not on NuGet yet; the package id is Egoushka.X402.Mcp.",
    status: "building",
    name: "x402-mcp-dotnet",
    lang: "C#", shape: "MCP library",
    href: "https://github.com/Egoushka/x402-mcp-dotnet",
    writeup: "paid-mcp-tools",
    summary:
      "Lets a .NET MCP tool charge an AI agent per call in USDC over HTTP 402, and never charges for a call that failed.",
    description:
      "The x402 MCP transport for the official MCP C# SDK. A tool marked [PaidTool] answers an unpaid call with a price; the agent signs a USDC transfer authorization and calls again with it in the call's metadata. The server checks that the payment is for this tool, at this price, to this address and inside its time window, has a facilitator verify it, runs the tool, and settles only after the tool succeeds: a tool that fails is never charged, and a settlement that fails withholds the output. The server never holds a key. It builds on michielpost/x402-dotnet for the wire types, the facilitator client and the wallet; other .NET x402 libraries charge for HTTP endpoints, and this one charges for tool calls. Tested against the public x402.org testnet facilitator up to verification.",
    topics: ["dotnet", "mcp"],
    readings: [
      { label: "Price of the sample tool", value: "0.001 USDC a call", source: "README.md, in atomic units", ref: "Egoushka/x402-mcp-dotnet@6e758e4:README.md#L42" },
      { label: "Tests", value: "in process, real signatures", source: "the tests/ project; the facilitator is a fake; the count is not restated because the 2026-10 figure (12) is out of date" },
      { label: "Real payments settled", value: "none yet", source: "the README's Limits section" },
    ],
  },
  {
    slug: "implock",
    visibility: "public",
    tech: ["C#", ".NET 10", "Roslyn source generator", "xUnit"],
    phase:
      "Works from a clean clone. Not on NuGet yet, and the sample lock came from a scripted stand-in, not a real model, so how often a real model's body differs from a hand-written one is not measured.",
    status: "running",
    name: "implock",
    lang: "C#", shape: "source generator",
    href: "https://github.com/Egoushka/implock",
    writeup: "implock",
    summary:
      "A C# method signature and doc comment are the spec; a model writes the body once and a committed lock file keeps it, so builds never call a model.",
    description:
      "A partial method marked [Implement] is the spec: its signature, its XML doc comment and optional named tests. `implock generate` pipes a prompt built from it to a model command you name, refuses a body that does not parse or compile, and writes the body to implement.lock, a plain-text file you review and commit. A Roslyn source generator emits the body from the lock and never reads a model. The spec is hashed with SHA-256, so an edited spec makes its entry stale and the build fails with a diagnostic (IMPL001 to IMPL004). `implock report` compares a hand-written body with a generated one and lists the input classes where the original rejects and the generated body accepts. It has no API client, no network code and no keys.",
    topics: ["dotnet", "architecture"],
    readings: [
      { label: "Tests", value: "97, 0 failed", source: "dotnet test on the commit", ref: "Egoushka/implock@e47a367:README.md#L85" },
      { label: "On NuGet", value: "not yet", source: "the README's Why and What it does sections", ref: "Egoushka/implock@e47a367:README.md#L44" },
    ],
  },
  {
    slug: "whetstone",
    side: true,
    visibility: "public",
    tech: ["C#", ".NET 10", "ASP.NET Core", "MCP", "SQLite", "xUnit"],
    phase:
      "Archived on 2026-11-01 and folded into chargehand. Created 2026-10-02 and archived 2026-11-01, it never showed that a learned prompt beat a fixed one; the labels needed to promote a winner never arrived. The two fixed briefs live on as static text.",
    status: "paused",
    name: "whetstone",
    lang: "C#", shape: "prompt enhancer",
    href: "https://github.com/Egoushka/whetstone",
    archived: "2026-11-01",
    summary:
      "A prompt enhancer meant to learn from my own past prompts. It never got the labels to promote a winner, so I archived it.",
    description:
      "A personal service behind two MCP tools, enhance and feedback. The idea is that a client sends a prompt before running it, gets back a better one built from my own earlier prompts that went well, and reports afterwards what happened, so the outcome is what it learns from. That was the plan, not the state: enhance answered with the same prompt every time and said so in its reason field. What exists is the contract, a server over stdio and HTTP that returns the original prompt if the enhancer is late or fails, and a SQLite store, one file per user. Each call is stored with secret-shaped text replaced before anything is written, and export and forget are terminal commands rather than tools, so an agent with whetstone in its tool list cannot read or delete the store. The redactor matches patterns, so a secret written in words survives it, and so does an unlabelled 40-character hex string that reads as a git sha. The bar for the store is a week of my own use with a clean gitleaks pass over the export; that week is not recorded yet.",
    resumeLine:
      "Prompt enhancer behind two MCP tools in .NET 10: per-user SQLite store with secrets redacted before the write, export and delete as terminal-only commands; pass-through, no learning; archived.",
    topics: ["dotnet", "mcp"],
    readings: [
    ],
  },
  {
    slug: "senses",
    side: true,
    visibility: "private",
    tech: ["C#", ".NET 10", "ASP.NET Core", "MCP", "PostgreSQL", "Dapper", "Loki", "ntfy", "Testcontainers", "xUnit", "Docker", "GitHub Actions"],
    phase:
      "v0.1.5, running on my homelab since 2026-11-01. It has run against the real router, NetFlow and Wakapi output, and early checks found and fixed misses; the week of spot checks is not signed off. Away-from-home context does not exist, so leaving the house at night with the phone reads as dozing off.",
    status: "building",
    name: "senses",
    lang: "C#", shape: "perception layer",
    href: "",
    summary:
      "Turns the router, network flow records, coding heartbeats and a sleep ring into four named states, each with the evidence it was decided on.",
    description:
      "A perception layer for my AI. The AI never sees a raw signal, only a state: home, on a call, in deep work or asleep, with a confidence and the short facts it rests on. Home is one of my devices in the router’s Wi-Fi registration table. A call is a two-way UDP flow of at least 30 kbit/s each way for a one-minute NetFlow bucket, which a download or a stream does not produce. Deep work is Wakapi heartbeats in 20 of the last 25 minutes with no call. Asleep is a night-time guess — home, the phone under 5 kB a minute for twenty minutes, no coding, no call — which the Oura ring replaces with its own bounds once it syncs. A sense that goes down makes its states unknown rather than closing them, because a missing signal is not evidence that I left. Any MCP client can ask what is true now or what happened over a range, and every change is published to ntfy. It has run on my homelab since 1 November. The first fixtures were synthetic, written from documentation; a NetFlow LAN-export action was added after a format bug showed up on real output.",
    resumeLine:
      "Perception layer in .NET 10: router, NetFlow, Wakapi and Oura signals reduced to four evidenced states, served over MCP and ntfy; 232 test methods, running on my homelab.",
    topics: ["dotnet", "mcp", "postgres", "self-hosting"],
    readings: [
      { label: "States", value: "4", source: "home, on_call, deep_work, asleep; the States table in README.md" },
      { label: "Tests", value: "232 test methods", source: "counted with git grep for Fact and Theory on origin/main, 2026-12-02; not run" },
      { label: "Review", value: "6 important findings, all fixed", source: "docs/HANDOFF.md: a model review of the whole branch, no critical findings; each fix written test-first" },
      { label: "Success bar", value: "9 of 10 spot checks over a week", source: "docs/specs/2026-10-05-senses-design.md; the week is not signed off" },
      { label: "Deployed", value: "yes, since 1 November", source: "stacks/senses in the homelab repository, image 0.1.5" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "jarvis",
    side: true,
    visibility: "private",
    tech: ["TypeScript", "Node.js 26", "AG-UI", "MCP", "Biome", "node:test", "Docker", "GitHub Actions"],
    phase:
      "0.8.0-rc.11, last release 2026-11-01. I stopped using it on 2026-11-25 and retired its stacks the next day; kiwi took its place and is porting the audit log and rules. Corrections became rules and a request could become a brief for a draft pull request, but no real dev run happened and the month-6 blind test will not run here. Exporting rules to my other agents, Telegram and anything proactive do not exist; approvals exist only as a tap in the web app.",
    status: "paused",
    name: "JARVIS",
    lang: "TypeScript", shape: "assistant",
    href: "",
    summary:
      "A personal assistant that turns my corrections into rules, built to fail a pre-registered blind test at month 6 if it is no better than a plain one.",
    description:
      "A personal assistant built to test one claim: that an assistant shaped by how its owner corrects it beats a plain one with the same memory tools. The claim has a kill test written down before the code — a blind A/B of 60 trials against a control arm, 37 wins to pass, at month 6 — so the project can fail on a date it cannot move. What exists is the harness around that claim. Its own agent loop runs any model behind an OpenAI-compatible proxy, with my MCP tools loaded on demand. Every run has a cost read from the proxy, a budget that stops the loop, and a hash-chained audit log, and every reply can say why it said what it said. Memory is recalled at the start of a run and written only through a reviewed path. A mark or veto on any reply is stored as evidence and a model distils it into a rule, a step I measured before trusting: 20 of 20 outputs accepted on 20 corrections against a bar of 16, where the cheaper model scored 19 and its one miss turned a one-off request into a standing rule. 0.7 lets it write a task brief and hand it to chargehand, which opens a draft pull request. JARVIS holds no write tool and never merges. That path is not proven: the sessions that would run a brief are switched off, so no real dev run exists, and no A/B result does either.",
    resumeLine:
      "Personal AI harness in TypeScript: cost-capped, hash-chain-audited runs, reviewed memory, corrections distilled into rules; 310 tests at v0.7.0, with a pre-registered month-6 blind test as the kill criterion.",
    topics: ["typescript", "mcp", "architecture"],
    readings: [
      { label: "Releases", value: "19 tagged, v0.1.0 → v0.8.0-rc.11", source: "git tags, 2026-09-28 to 2026-11-01" },
      { label: "Tests", value: "310 passing at v0.7.0", source: "node --test on origin/main at v0.7.0, rerun 2026-10-05; not rerun since" },
      { label: "Rule extractor", value: "20 of 20 accepted, bar 16", source: "docs/research/2026-10-05-rule-extractor.md: first prompt, run once; 10 of the 20 corrections invented, 4 meant to be rejected. The cheaper model scored 19" },
      { label: "Recall", value: "10 of 10, bar 8", source: "CHANGELOG.md 0.5.0, scored on the deploy; the questions were drafted from the stored facts, so this shows recall works, not how it does on new wording" },
      { label: "Blind test", value: "60 trials, 37 wins to pass", source: "docs/JARVIS_Context.md, kill criteria; no result exists, and none will: the project is retired" },
      { label: "Real dev runs", value: "0", source: "CHANGELOG.md 0.7.0: “Not checked: a real dev run”" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "plainsight",
    side: true,
    visibility: "private",
    tech: ["C#", ".NET 10", "ASP.NET Core", "Razor Pages", "htmx", "SQLite", "JSON Schema", "chargehand", "GitHub API", "Docker", "xUnit"],
    phase:
      "Phase 5 of 5, channels, in progress; the phase 3 and 4 exits are recorded as met. It has drafted and published my GitHub README and website posts through the review queue, and runs on my homelab, tailnet only. Website posts and signal collectors are built, LinkedIn is assisted only, and no channel post has gone out yet.",
    status: "building",
    name: "Plainsight",
    lang: "C#", shape: "content engine",
    href: "",
    summary:
      "Drafts my public profile from facts I can cite, and rejects any sentence whose claim it cannot trace to one.",
    description:
      "A self-hosted service that keeps my public presence consistent and turns real work into drafts, with nothing reaching a platform without my approval. It reads a versioned identity file in which each fact carries its evidence, a visibility level and a last-verified date; private facts are dropped before a prompt is built and refused again at the model port. The model returns claims, each citing a fact id, and the engine assembles the text itself. A deterministic lint and a claim check then run: a number has to appear in the cited fact, and so do enough of the claim’s words. Failing drafts are queued anyway, with the findings shown. The first real run showed the check working and the prompt failing: the model merged eleven facts into three claims citing one id each, all three were rejected at 18% to 31% word overlap, and after a prompt rule of one fact per claim four of four were supported. The result is a diff in a review queue, a CLI or a web page, that I approve, edit or reject; approval opens a pull request on the profile README between marker comments, or sets the bio. Platforms whose terms forbid automation are never driven by a browser bot. They get a copy-paste checklist instead. It has published my profile README and website posts through the review queue; channel posts have not started.",
    resumeLine:
      "Self-hosted content engine in .NET 10: drafts from a visibility-filtered identity file, a deterministic claim check against cited facts, a review queue, GitHub publishers; 581 test methods, no channel post yet.",
    topics: ["dotnet", "architecture", "aspnet"],
    readings: [
      { label: "Tests", value: "581 test methods", source: "counted with git grep over the 8 test directories, 2026-12-02; not run" },
      { label: "First real run", value: "3 of 3 claims rejected, then 4 of 4 supported", source: "CHANGELOG.md, Unreleased: README intro from 11 facts, before and after the one-fact-per-claim prompt rule" },
      { label: "Spend cap", value: "USD 0.05 per draft", source: "docs/demo-v0.md; generate announces it before any model call" },
      { label: "Decisions", value: "26 ADRs, all accepted", source: "docs/adr, 0000 to 0025, counted by status line, 2026-12-02" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "nytka",
    side: true,
    writeup: "nytka-what-it-is",
    visibility: "public",
    tech: ["C#", ".NET 10", "ASP.NET Core", "Postgres", "Dapper", "DbUp", "ONNX Runtime", "Silero VAD", "MCP", "Docker", "Kotlin", "xUnit", "Testcontainers"],
    phase:
      "Server 0.36 and app 0.26, before 1.0. Capture, transcription, summaries, search, webhooks and MCP run. The week of wear with the official app uninstalled has not been verified, there are no live transcripts, and the app installs from a GitHub APK or Obtainium, not from F-Droid.",
    status: "building",
    name: "Nytka",
    lang: "C#", shape: "audio warehouse",
    href: "https://github.com/nytka-app/server",
    summary:
      "Keeps an Omi pendant's recordings, transcripts and summaries on a server I run, instead of in the vendor's cloud.",
    description:
      "A self-hosted server and an Android app for the Omi AI necklace. The app takes the pendant's audio over Bluetooth, queues it on the phone and uploads it; the server drops silence, sends the speech to a transcription endpoint I choose, groups it into conversations by capture time and, with a language model I choose, writes titles, summaries, tasks and memories. Search, webhooks and an MCP endpoint, mostly read-only, sit on top, so an assistant can read the conversations directly. The choice that shaped it is that times are capture times: the pendant stops sending in silence and Bluetooth drops frames, so a sample index never converts to a time by dividing by the sample rate. What is missing is the proof. A week of wear with the official app uninstalled and no lost audio is the milestone, the server has a coverage report to measure it, and the Bluetooth and sync fixes behind it are not yet verified. Live transcripts, F-Droid and a 1.0 release do not exist.",
    resumeLine:
      "Self-hosted server for the Omi AI necklace in .NET 10 and Postgres: audio to transcripts, summaries and search on my own box, with an MCP endpoint, mostly read-only; Android app in Kotlin.",
    topics: ["dotnet", "aspnet", "postgres", "self-hosting", "mcp", "docker"],
    readings: [
      { label: "Releases", value: "0.1.0 → 0.36.10 server, 0.26.5 app", source: "git tags of each repository, read 2026-12-02" },
      { label: "Audio kept", value: "14 days", source: "default of Nytka__Audio__RetentionDays; silence is dropped at once", ref: "nytka-app/server@8984e36:.env.example#L46" },
      { label: "MCP tools", value: "22: 19 read, 3 write behind an admin token", source: "the server README table; its ROADMAP counts 16, so the number is the README’s" },
      { label: "Tests", value: "1,897 Fact and Theory methods", source: "counted with git grep over tests/ on origin/main, 2026-12-02; not run" },
      { label: "Users", value: "1 — me", source: "counted" },
    ],
  },
  {
    slug: "periscope",
    visibility: "public",
    tech: ["Rust", "Axum", "MCP", "Angular", "TypeScript", "Docker", "CDP", "WebDriver BiDi"],
    phase:
      "Version 0.1.0. Some behaviour is covered only by tests against fake endpoints, and the guide marks those places as not verified. It publishes no port, has no hosted service, and cannot filter private networks for UDP without host firewall rules.",
    status: "building",
    name: "periscope",
    lang: "Rust", shape: "shared browser",
    href: "https://github.com/Egoushka/periscope",
    summary:
      "A browser an AI agent drives over MCP while a person watches the same session live, takes over for a captcha or a login, and hands back.",
    description:
      "A browser that an agent and a person share. The agent drives a session over MCP; you watch the same session live in the web UI. When the agent meets something it must not do itself, such as a captcha, a login or a card number, it asks you to take over, and you hand back when the step is done. Password, card and one-time-code fields are refused for agents, which call handoff instead. A control plane written in Rust owns sessions, saved profiles and memory limits, and speaks MCP, REST and a WebSocket to the Angular UI. Each browser engine runs in its own container behind a small supervisor, and the control plane drives it over CDP or WebDriver BiDi. Four engines are supported (chromium, firefox, moli, lightpanda) plus a fetch tier that reads pages as text without running scripts; with engine auto it picks the lightest one that works. You run it yourself with Docker Compose and put your own reverse proxy in front, because it publishes no port. What is missing: a hosted service, UDP filtering by destination, and verification of the behaviour the guide marks as tested only against fake endpoints.",
    topics: ["mcp", "docker", "angular"],
    readings: [
      { label: "Release", value: "0.1.0", source: "the git tag v0.1.0 of the repository, read 2026-12-08" },
      { label: "Engines", value: "4, plus a text-only fetch tier", source: "counted in docs/guide/index.md of the repository on 2026-12-08" },
      { label: "Images", value: "2, published on a v* tag", source: "docs/guide/index.md: ghcr.io/egoushka/periscope and periscope-session, built by the repository’s CI" },
    ],
  },
  {
    slug: "handdesk",
    visibility: "public",
    tech: ["Swift", "ScreenCaptureKit", "H.264", "TypeScript", "WebXR", "Vite", "WebSocket"],
    phase:
      "Version 0.4.0. macOS 14 or newer only. Mac audio, clipboard sync, Mac notifications in space and dictation are not built, the build is not signed or notarized by Apple, and the gesture thresholds are starting values that have not been tuned on a headset.",
    status: "running",
    name: "handdesk",
    lang: "Swift", shape: "Mac desktop in a headset",
    href: "https://github.com/Egoushka/handdesk",
    summary:
      "Shows a Mac’s displays as panels in a Meta Quest 3 and turns hand movements into Mac mouse and keyboard events.",
    description:
      "Use a Mac on a Meta Quest 3 with your hands: pinch to click, two fingers to scroll, a three-finger swipe to switch Spaces, and a virtual keyboard you type on at your real desk. A small Swift agent on the Mac captures the displays with ScreenCaptureKit, encodes them as H.264 and serves them, with a web page, on localhost. You open that page in the Quest Browser; there is no APK and no store. The page reads hand joints with WebXR, classifies gestures in TypeScript and sends JSON events to the agent over one WebSocket, and the agent posts them to macOS as mouse and key events. The Quest reaches the Mac through adb reverse. There is no cloud service and no telemetry; the stream goes only to the paired headset. It does not run on Windows or Linux, and it does not forward audio, sync the clipboard, show Mac notifications in space or take dictation.",
    topics: ["typescript"],
    readings: [
      { label: "Release", value: "v0.4.0", source: "the latest git tag and release of the repository, read 2026-12-08" },
      { label: "Platform", value: "macOS 14 or newer, Meta Quest 3", source: "platforms in agent/Package.swift of the repository; the Quest model is from docs/guide/index.md" },
      { label: "Data leaves the Mac", value: "only to the paired headset", source: "docs/guide/index.md and THREAT-MODEL.md of the repository; no cloud service, no telemetry" },
    ],
  },
  {
    slug: "tin",
    visibility: "public",
    tech: ["Rust", "Kotlin", "MCP", "Android AppFunctions", "macOS App Intents", "Shizuku", "TOML"],
    phase:
      "Active. It has no TLS (the approvals server URL is http, meant for a private network), does not serve other users or work profiles, does not run on iOS, and does not pass App Intent parameters on the Mac yet.",
    status: "running",
    name: "tin",
    lang: "Rust", shape: "MCP server",
    href: "https://github.com/Egoushka/tin",
    summary:
      "Lets an AI agent use an Android phone or a Mac through MCP: each app’s own functions and the device’s state become typed tools, and nothing changes without a tap.",
    description:
      "A small Rust program that turns what a phone or a Mac can do into tools for an AI agent, over MCP. On Android 16 it lists every AppFunction the installed apps publish and exposes each as a tool with a JSON Schema, next to system tools for notifications, usage, the foreground app, screen text, a numbered screenshot, battery and connectivity, and write verbs such as tap, swipe, type_text and launch. On a Mac the App Intents that installed apps publish become tools, beside memory, process and launch-agent tools. Speech to text on the phone is off by default. On Android it runs as the shell user, started by the tin app through Shizuku, and your computer reaches it with adb forward. Nothing runs unless a policy file names it, anything that changes state is held until you tap Run in the approvals app, and anything that can move money never runs: banking packages and function ids containing words such as topup, pay or transfer are refused, and a false positive is the safe direction. It makes no call to a server from the phone. The code is MIT, except two Android folders under GPL-3.0.",
    topics: ["mcp"],
    readings: [
      { label: "Release", value: "v0.1.79", source: "the latest git tag of the repository, read 2026-12-08" },
      { label: "Money", value: "never runs, whatever the policy says", source: "core/src/policy.rs of the repository, as described in docs/guide/index.md" },
      { label: "State changes", value: "held until a tap in the approvals app", source: "docs/guide/index.md of the repository" },
      { label: "Licence", value: "MIT; two folders GPL-3.0", source: "android/kvaesitso and android/home, per docs/guide/index.md" },
    ],
  },
  {
    slug: "agent-checks",
    visibility: "public",
    tech: ["Python", "ast-grep", "ruff", "typos", "shellcheck", "lefthook", "GitHub Actions", "Claude Code hooks"],
    phase:
      "Version 0.1.6. It is not on PyPI or the GitHub Marketplace yet and installs from a git tag. The change-record format is a draft (v0.1).",
    status: "running",
    name: "agent-checks",
    lang: "Python", shape: "diff checker",
    href: "https://github.com/Egoushka/agent-checks",
    summary:
      "Checks the lines a change adds and fails with a message written to the coding agent that wrote them: what is wrong and what to do instead.",
    description:
      "A command line tool in Python (3.11 or newer, standard library only at run time) that runs the same check in four places: on a Claude Code edit as a PostToolUse hook, on git commit through lefthook, on a pull request as a GitHub Action, and by hand or from an orchestrator. It looks only at lines the change adds, so old code never blocks new work. Three passes run in parallel: regular-expression rules on the added lines, structural rules run by ast-grep, and the linters typos, ruff and shellcheck filtered to the added lines. The rules catch skipped, focused or tautological tests, tests with no assertion, fixed sleeps in tests, deleted tests and assertions, empty catches, silenced warnings, weakened quality gates, stubs, to-do markers with no issue, commented-out code, committed private keys and .env files, and a few Docker Compose and .NET mistakes. It is a mechanism for repositories you own, not a prompt file. It is not a formatter, not a linter for old code (check --all is a report, not a gate), and it does not run builds or tests; the one exception is diff coverage, which reads a coverage report your tests already wrote.",
    topics: ["python", "ci-cd"],
    readings: [
      { label: "Release", value: "0.1.6", source: "version in pyproject.toml of the repository, and its git tag v0.1.6, read 2026-12-08" },
      { label: "Runs in", value: "4 places", source: "counted in docs/guide/index.md of the repository on 2026-12-08: Claude Code hook, git commit, GitHub Action, by hand" },
      { label: "Distribution", value: "git tag only", source: "docs/guide/index.md of the repository: not on PyPI or the GitHub Marketplace yet" },
    ],
  },
  {
    slug: "warp-swiftbar",
    visibility: "public",
    tech: ["Bash", "SwiftBar", "warp-cli", "jq", "launchctl"],
    phase:
      "Version 0.1.0, one script with no release artifacts. I could not run it against a live WARP client while its docs were written, so menu behaviour comes from reading the script and from two offline test scripts. macOS only.",
    status: "running",
    name: "warp-swiftbar",
    lang: "Bash", shape: "menu-bar plugin",
    href: "https://github.com/Egoushka/warp-swiftbar",
    summary:
      "A SwiftBar menu-bar plugin for the Cloudflare WARP client, so the app window can be closed and the tunnel kept.",
    description:
      "One shell script that SwiftBar runs every 10 seconds and draws as a menu-bar item. It talks to the WARP daemon through warp-cli, the same way the official app does. It shows a status icon (connected, connecting, disconnected, daemon down), connect and disconnect (hidden when your organization locks the switch), the countdown to your organization’s auto-reconnect after a manual disconnect, the organization, mode and tunnel protocol, a virtual-network switcher, and the split-tunnel list, where a click copies an entry. A red label appears when the network interface that carries Tailscale traffic changes 3 or more times in 5 minutes. Freeze stops and disables the WARP daemon so nothing can reconnect it; that switches off the daemon that enforces an organization’s policy, so it is for a machine where that is yours to decide. It does not override Zero Trust policy, it is not a WARP client (the Cloudflare app must be installed, because the daemon and warp-cli come with it), and it runs on macOS only.",
    topics: ["tailscale"],
    readings: [
      { label: "Release", value: "v0.1.0", source: "the xbar.version line of warp.10s.sh in the repository, read 2026-12-08" },
      { label: "Refresh", value: "every 10 seconds", source: "the 10s in the file name warp.10s.sh, which is SwiftBar’s convention" },
      { label: "Flapping rule", value: "3 or more interface changes in 5 minutes", source: "docs/guide/index.md of the repository" },
      { label: "Tests", value: "2 scripts, run offline", source: "test/flap.sh and test/freeze.sh, counted in the repository on 2026-12-08; not run here" },
    ],
  },
  {
    slug: "brickyard",
    visibility: "public",
    tech: ["Rust", "tree-sitter", "SQLite", "BLAKE3", "MCP", "clap", "rayon"],
    phase:
      "Version 0.1.0, built from source; there is no binary release. It knows definitions, not types or references, and it matches by words, not embeddings.",
    status: "building",
    name: "brickyard",
    lang: "Rust", shape: "code index",
    href: "https://github.com/Egoushka/brickyard",
    summary:
      "Keeps a repository’s code as a database of parts, so you or an agent can ask whether a function already exists before writing it.",
    description:
      "A part is one definition: a function, method, class, struct, trait, interface, type, enum or impl block. Brickyard parses the files with tree-sitter, stores every part in a local SQLite database, and answers in one line per part. find takes plain words or identifiers and returns the matching parts, best first; show prints the current source of one part; dups groups parts with the same shape, most duplicated lines first, which lists copy-paste clones that differ only in names and literals. Before each answer it re-indexes the files that changed. It reads Rust, Python, TypeScript, JavaScript, Go and C#, and it runs as an MCP server so an agent can call find and show itself. It is not a language server (it parses without building the project), not a semantic search, and not a service: it is one binary, the index is a file on your disk, and nothing is uploaded.",
    topics: ["mcp"],
    readings: [
      { label: "Release", value: "0.1.0", source: "version in Cargo.toml of the repository, read 2026-12-08; no git tag and no binary release exist" },
      { label: "Languages", value: "6", source: "counted in docs/guide/index.md of the repository on 2026-12-08: Rust, Python, TypeScript, JavaScript, Go, C#" },
      { label: "MCP tools", value: "4", source: "the count named in docs/guide/index.md of the repository, which lists them in docs/guide/mcp.md" },
      { label: "Index", value: "one SQLite file on your disk", source: "docs/guide/index.md of the repository; nothing is uploaded" },
    ],
  },
  {
    slug: "switchknife",
    visibility: "public",
    packages: [
      { name: "Switchknife.Facts", href: "https://www.nuget.org/packages/Switchknife.Facts" },
      { name: "Switchknife.Facts.Testing", href: "https://www.nuget.org/packages/Switchknife.Facts.Testing" },
      { name: "Switchknife.Hosting", href: "https://www.nuget.org/packages/Switchknife.Hosting" },
      { name: "Switchknife.Journal", href: "https://www.nuget.org/packages/Switchknife.Journal" },
      { name: "Switchknife.McpGuard", href: "https://www.nuget.org/packages/Switchknife.McpGuard" },
      { name: "Switchknife.Migrations", href: "https://www.nuget.org/packages/Switchknife.Migrations" },
      { name: "Switchknife.Testing.Http", href: "https://www.nuget.org/packages/Switchknife.Testing.Http" },
      { name: "Switchknife.Testing.Postgres", href: "https://www.nuget.org/packages/Switchknife.Testing.Postgres" },
    ],
    tech: ["C#", ".NET 10", "Native AOT", "PostgreSQL", "SQLite", "Testcontainers", "NuGet"],
    phase:
      "Versions are 0.x, so an API may change between minor versions. 8 of the 12 packages are on nuget.org; Journal.Postgres, Knowledge, Pace and SafeFetch are built from a clone.",
    status: "building",
    name: "Switchknife",
    lang: "C#", shape: "library family",
    href: "https://github.com/Egoushka/switchknife",
    summary:
      "Small .NET 10 libraries for services that run unwatched: a durable step journal, bi-temporal facts, a guarded fetch, a migration runner.",
    description:
      "A family of small .NET 10 libraries in one repository, MIT licensed. Each package does one job, works with Native AOT and does not depend on the others unless its page says so. Facts keeps bi-temporal facts in PostgreSQL. Journal is a durable step journal on SQLite, with Journal.Postgres as its PostgreSQL store. Hosting is a polling BackgroundService that never stops the host. McpGuard checks origin, bearer token and host for an MCP endpoint. Migrations applies embedded SQL scripts to PostgreSQL. SafeFetch fetches a URL named by untrusted input safely. Pace is a pacing engine for a shared AI subscription allowance. Knowledge adds retrieval and an ideas chain over Facts. Testing.Http is a stub HttpMessageHandler and Testing.Postgres a PostgreSQL container for integration tests. A tag of the form package/vversion releases one package alone. It is not a framework: there is no shared host, container or configuration system to adopt. Journal is not a workflow engine, Facts never calls a model and never holds your source text, and there is no hosted service.",
    topics: ["dotnet", "postgres", "mcp"],
    readings: [
      { label: "Packages", value: "12 in the repository, 8 on nuget.org", source: "counted in src/ of the repository, and checked against the nuget.org package index, both on 2026-12-08" },
      { label: "Native AOT", value: "11 of 12 packages", source: "docs/guide/index.md of the repository: every package except Switchknife.Testing.Postgres, whose Testcontainers dependency has no AOT support" },
      { label: "Versions", value: "0.x", source: "docs/guide/index.md of the repository; the API may change between minor versions" },
    ],
  },
  {
    slug: "claude-mods",
    visibility: "public",
    tech: ["TypeScript", "Claude Code plugins", "Claude Code hooks", "MCP"],
    phase:
      "Mod versions run from 0.1.0 to 0.1.4. Not every mod has been looked at on screen in every surface: the redline, runstrip and switchboard READMEs say the Desktop app has not been checked. guardrails is a seatbelt against mistakes, not a security boundary.",
    status: "running",
    name: "claude-mods",
    lang: "TypeScript", shape: "plugin marketplace",
    href: "https://github.com/Egoushka/claude-mods",
    summary:
      "A marketplace of mods for Claude Code: each is a plugin whose hooks are one TypeScript module, and each installs on its own.",
    description:
      "A mod is a Claude Code plugin whose hooks are one TypeScript module running inside the CLI. It can stop or rewrite a tool call, edit what the model reads, draw a pane or a row above the prompt, call MCP servers and make its own model requests. Each mod is a folder under mods/, listed in the marketplace file, and installs on its own; no mod needs another and there is no install-everything step. The mods cover boundaries and secret masking (guardrails), model routing and context coaching (thrift), moving unused tools behind ToolSearch (tool-diet), stripping filler and flagging claims with no source (voice), memory recall (recall), a usage-window toast (ratewatch), a /cockpit pane (cockpit), typed shell tools (cli-tools), a read-only reviewer (rival), mod proposals you approve in a dialog (forge), active hours per repository (ledger), file-change replay (replay), and rows for a waiting session, a running chargehand run and a red health command or CI (switchboard, runstrip, redline). Mods run with your session’s access, so the guide says to read a mod before installing it. Every personal value, such as hosts, MCP server names and paths, is a setting that defaults to off.",
    topics: ["typescript"],
    readings: [
      { label: "Mods", value: "15", source: "counted in mods/ and in the marketplace file of the repository on 2026-12-08; its README says sixteen, the folder and the file hold fifteen" },
      { label: "Versions", value: "0.1.0 to 0.1.4", source: "docs/guide/index.md of the repository, citing each mod’s .claude-plugin/plugin.json" },
      { label: "CI", value: "validates and tests every mod against a pinned Claude Code release", source: "docs/guide/index.md of the repository, citing .github/workflows/ci.yml" },
    ],
  },
  {
    slug: "levelset",
    visibility: "public",
    tech: [".NET 10", "ASP.NET Core", "Headless Chrome", "GitHub Action"],
    phase:
      "No release is tagged in the repository yet. The WebMCP checks are all marked draft in the score because WebMCP itself is a draft. Only hosted scanning of private sites is paid; the web check, every catalog check and the GitHub Action are free.",
    status: "building",
    name: "Levelset",
    lang: "C#", shape: "web service, CLI and GitHub Action",
    href: "https://github.com/Egoushka/levelset",
    summary:
      "Gives a website a score out of 100 for how ready it is for AI agents, with a copy-paste fix for each finding.",
    description:
      "You give Levelset a URL and it returns a score out of 100, a letter grade and a list of findings. Each finding has an ID, a severity, a link to the spec it comes from and a fix you can copy. It looks at what an agent runs into: WebMCP tools a page registers in the browser, an MCP server the site advertises, x402 payment challenges, llms.txt, robots.txt, the sitemap, markdown versions of pages, and basic hygiene such as HTTPS, bot challenges and response time. It reads descriptors and challenges only: it never calls a tool, submits a form or sends a payment, and it is not a crawler, a security scanner or a load test. It runs as a web page and API, as an MCP tool, as a CLI and as a GitHub Action that can fail a pull request when the score drops or a new error appears. The report has an agent format with ranked fixes and a prompt for each one. The source is available under FSL-1.1-ALv2; each release becomes Apache 2.0 two years after it ships.",
    topics: ["dotnet", "aspnet", "mcp", "ci-cd"],
    readings: [
      { label: "Checks", value: "5 categories", source: "docs/guide/how-it-works.md of the repository: WebMCP, MCP, x402, Discovery, Hygiene" },
      { label: "Licence", value: "FSL-1.1-ALv2", source: "LICENSE.md of the repository" },
    ],
  },
  {
    slug: "ghgate",
    visibility: "public",
    tech: ["Go", "Docker"],
    phase:
      "The README calls this version v0 and tags v0.1.0 and v0.1.1. The Go tests run against a fake upstream; the live check, scripts/e2e.sh, needs a real token. The admin listener has no authentication, so it belongs on a private network. There is no disk cache, no per-client budget, no webhook-fed state and no dashboard.",
    status: "running",
    name: "ghgate",
    lang: "Go", shape: "forward proxy",
    href: "https://github.com/Egoushka/ghgate",
    summary:
      "A GitHub gateway for AI agents: a caching forward proxy that keeps the real GitHub tokens away from the agents that use it.",
    description:
      "Agents point gh, git or github-mcp at ghgate, and ghgate forwards their requests to GitHub with real credentials the agents never see. It caches and coalesces reads, so the same read from several agents goes to GitHub once, and it revalidates every hit with an ETag; GitHub does not count a 304 Not Modified against the rate limit. Reads can use a GitHub App's own rate-limit bucket and writes use yours, a personal access token or another App. Each agent gets a client token whose SHA-256 is checked against the config and swapped for the real credential on the way out; a broker mode scopes a client to some repositories and mints short-lived tokens. It is a standard forward proxy, so the client trusts a CA certificate and nothing else changes; each intercepted host has its own CA with name constraints. A stats endpoint counts requests, cache outcomes, upstream calls and refusals per client. It is not a general HTTPS proxy: it intercepts only the hosts in its config, github.com and api.github.com by default. It ships as a static binary with an install script and as a distroless container image. MIT licensed.",
    topics: ["architecture", "docker"],
    readings: [
      { label: "Status", value: "v0", source: "README.md of the repository" },
      { label: "Tags", value: "v0.1.0 and v0.1.1", source: "git tags of the repository" },
    ],
  },
  {
    slug: "recipes",
    visibility: "public",
    tech: [".NET 10", "ASP.NET Core", "SQLite", "MCP", "Docker"],
    phase:
      "The README marks it Active and the repository has the tag v0.1.0. It serves one owner behind one bearer token. There is no recipe import from a link, no photos or voice, and no cook log with ratings; meaning search needs an embedding endpoint you provide, and without one it answers by text and says so.",
    status: "running",
    name: "recipes",
    lang: "C#", shape: "service with an MCP endpoint",
    href: "https://github.com/Egoushka/recipes",
    summary:
      "A small cooking journal service: versioned entries, text and meaning search, an MCP endpoint and a phone-shell integration.",
    description:
      "recipes keeps a cooking journal that an AI assistant can read and write. An entry has a kind (recipe, technique, creation for something you made up, or config for numbers for a tool such as an oven dial), a title, a Markdown body, tags, optional JSON data and an optional source URL. Every save adds a version and old versions stay readable. Search runs by words with SQLite full-text search and by meaning with embeddings from an OpenAI-compatible endpoint you configure, and it combines both rankings. The MCP tools and the shell endpoints for the approvals phone shell call the same journal code, so a save from the phone and a save from an assistant take the same path. The first entry is an oven dial mapping gas marks 1 to 9 to degrees Celsius, flagged as not measured on your oven. It runs as one ASP.NET Core process with one SQLite file, shipped as a container image for linux/amd64 and linux/arm64, so you host it yourself.",
    topics: ["dotnet", "aspnet", "mcp", "self-hosting", "docker"],
    readings: [
      { label: "MCP tools", value: "5", source: "docs/guide/mcp.md of the repository: entry_search, entry_get, entry_save, dial_convert, journal_stats" },
    ],
  },
  {
    slug: "handrail",
    visibility: "public",
    tech: ["C#", "ASP.NET Core", "Roslyn source generator", "WebMCP"],
    phase:
      "The README marks it Parked: it works, and it is not under active change. The current version is 0.1.0-preview.1 and the packages are not published to nuget.org. WebMCP is a draft web standard with early browser support, so expect changes. Not built yet: Blazor components, minimal-API registration, an MCP bridge, a testing package and a paid-tool attribute.",
    status: "paused",
    name: "Handrail",
    lang: "C#", shape: "library",
    href: "https://github.com/Egoushka/handrail",
    summary:
      "Turns C# methods into WebMCP tools for ASP.NET Core, with the JSON Schema and the server-side safety checks generated from one attribute.",
    description:
      "You put one attribute, [WebMcpTool], on a C# method. At build time a source generator reads the method and emits a JSON Schema and a typed invoker. At run time a small browser script registers the method as a tool through document.modelContext, so an AI agent in the browser can call it. Every call goes to one endpoint, and before your method runs the server checks the content type, Sec-Fetch-Site, the antiforgery token, [Authorize], a per-user rate limit, the input against the schema and, for a tool that changes state, a one-time confirmation token; a state-changing tool with no explicit confirmation fails the build. It does not defend against script injection into your page, and it is not a general MCP server: it serves the browser, not a stdio or HTTP MCP client. WebMCP is a draft web standard from a Community Group report. Two packages, Handrail and Handrail.AspNetCore, target net8.0 and net10.0.",
    topics: ["dotnet", "aspnet", "mcp", "architecture"],
    readings: [
      { label: "Version", value: "0.1.0-preview.1", source: "VersionPrefix and VersionSuffix in Directory.Build.props of the repository" },
      { label: "Packages", value: "2", source: "Handrail and Handrail.AspNetCore, each with PackageId in its .csproj in src/" },
    ],
  },
  {
    slug: "subgate",
    visibility: "public",
    tech: [".NET 10", "ASP.NET Core", "SQLite", "Docker"],
    phase:
      "The README still says design, code starting, and that nothing is released; the guide says release 0.1.0 is published as a container image and runs in observe mode, where it always answers allow and a would field shows what enforce mode would have said. Enforce mode is planned for v0.2. It is independent software, not affiliated with or endorsed by Anthropic, and it serves one owner.",
    status: "building",
    name: "subgate",
    lang: "C#", shape: "self-hosted server",
    href: "https://github.com/Egoushka/subgate",
    summary:
      "A self-hosted ledger that gives each of your programs a paced weekly share of your own AI subscription.",
    description:
      "subgate is a small server you run yourself. It tracks the one weekly allowance your AI subscription gives you and splits it into shares, one for each of your programs: a coding agent, a nightly job, an assistant. Before a job, the program asks subgate whether it may start and how much is left; after the job, it reports what it used. subgate sits beside the subscription, never in front of it: your programs still call Anthropic directly on your login. It reads the plan's own meter from what your clients already receive, works out each program's share, and paces it so the allowance grows in a straight line across the week and unused allowance carries forward. It is not a proxy, so it cannot slow down or break a call; it never holds a token or key, and refuses any request that carries one; it does not rotate accounts or change how a client identifies itself; and it is not multi-user. Counters and leases are kept in one SQLite file. It is meant for your own subscription and your own programs, never to be hosted for other people. MIT licensed.",
    topics: ["dotnet", "aspnet", "self-hosting", "docker"],
    readings: [
      { label: "Release", value: "0.1.0, observe mode", source: "docs/guide/quickstart.md of the repository; the README still says nothing is released" },
    ],
  },
  {
    slug: "oberih",
    side: true,
    visibility: "private",
    tech: ["Python", "FastAPI", "python-stdnum", "Docker"],
    phase:
      "v0, parked since 2026-09. The address joining works, and the code recognises 15 identifier types for the Slavic-language states; names are untouched, and the better model measured for them will not load in the upstream image. The upstream, PasteGuard, is being replaced by my own guard in the gateway.",
    status: "paused",
    name: "Oberih",
    lang: "Python", shape: "detector",
    href: "",
    summary:
      "Catches the Ukrainian and Russian ID numbers a PII filter has no notion of, before the paste reaches a model.",
    description:
      "A PII detector that sits between PasteGuard’s proxy and its own detector, speaks the same /analyze contract, and adds what the upstream has no concept of: РНОКПП, ИНН, СНИЛС and both passport formats, each recognised by the checksum its issuer publishes rather than by shape, plus the postal addresses the upstream returns as fragments. It started from a measurement rather than an impression: on a 159-case Ukrainian and Russian set the shipped detector emits none of those five types — 0 of 36 spans — and scores F1 0.773 overall. Adding them takes it to 0.890, with 63 of 63 unchanged on PasteGuard’s own multilingual set. The rule that decides its shape is that it fails closed: if the upstream detector is unhealthy, /analyze answers 503 rather than an empty result, because an empty result from a masking proxy is an unmasked paste.",
    cyrillic: { "РНОКПП": "uk", "ИНН": "ru", "СНИЛС": "ru" },
    resumeLine:
      "Cyrillic-aware PII detector in Python over PasteGuard: checksum-validated UA/RU identifiers and address assembly, F1 0.773 → 0.890 on a 159-case set.",
    topics: ["python"],
    readings: [
      { label: "Accuracy", value: "F1 0.773 → 0.890", source: "159-case uk/ru set, run against PasteGuard 0.9.3 in 2026-09; eval/RESULTS.md" },
      { label: "What upstream finds", value: "0 of 36 identifiers", source: "same run; five UA/RU types, none emitted" },
      { label: "On upstream failure", value: "503, never an empty result", source: "the health rule in the service" },
    ],
  },
];


/**
 * What I would put my name to.
 *
 * Curated, not derived from the topic vocabulary: a derived list would put
 * Flutter on a backend CV because one app on my own phone is written in it, and
 * could never print Clean Architecture, EF Core, SQL Server or NgRx, because
 * those are not topics. The discipline is in `now` instead: every entry says
 * where it actually stands, including when that is "this is my gap". A skill
 * whose `now` line would have to be vague is not a skill I present.
 *
 * `wakatime` is the key my own Wakapi reports the language under. When the
 * box is publishing (see gen-status.sh in homelab-gitops) the page prints the measured
 * share beside the claim; when it is not, the claim stands alone. Nothing here
 * depends on the figure existing.
 */
export type Skill = {
  name: string;
  /** Key into lib/icons.ts. A brand mark where one exists, a drawn glyph where none does. */
  icon?: string;
  /**
   * What the graph calls it. "Background jobs and scheduling" is the right
   * name in a list and a 190px object in a diagram; the node says "Background
   * jobs" and the list below it still says the whole thing.
   */
  short?: string;
  /** Links to the hub, when the vocabulary has one. */
  topic?: TopicSlug;
  now: string;
  wakatime?: string;
};

export const skills: { group: string; items: Skill[] }[] = [
  {
    group: "Backend",
    items: [
      { name: "C# / .NET", icon: "dotnet", topic: "dotnet", wakatime: "C#",
        now: "Five years, and most of every working week." },
      { name: "ASP.NET Core", icon: "dotnet", topic: "aspnet",
        now: "Where the services live: APIs, background jobs, third-party integrations." },
      { name: "EF Core", icon: "database", now: "The default at work. Dapper when the query matters more than the mapping." },
      { name: "CQRS and vertical slices", icon: "pattern", short: "CQRS", topic: "architecture",
        now: "A greenfield .NET 9 backend built this way in 2025, and an opinion about when it is overkill." },
      { name: "Background jobs and scheduling", icon: "job", short: "Background jobs",
        now: "The part that fails quietly, which is why most of what I write about starts here." },
      { name: "RabbitMQ", icon: "rabbitmq", now: "Cross-service messaging at work: publishers, consumers and the retries around them." },
      { name: "Redis", icon: "redis", now: "Read caches and the invalidation that goes with them." },
    ],
  },
  {
    group: "Data",
    items: [
      { name: "PostgreSQL", icon: "postgresql", short: "Postgres", topic: "postgres", now: "Everywhere I get to choose. TimescaleDB when the rows are a time series." },
      { name: "SQL Server", icon: "sql", now: "At work. Deep SQL is the gap I named myself in 2026 and the one I am deliberately closing." },
      { name: "Python", icon: "python", topic: "python", wakatime: "Python",
        now: "Ingestion, retrieval and backtesting. Not where I would take complex business logic, and I say so before anyone asks." },
      { name: "Retrieval", icon: "search", topic: "retrieval", now: "Embeddings and vector search, and a working argument that most of what people index is noise." },
    ],
  },
  {
    group: "Infrastructure",
    items: [
      { name: "Docker Compose", icon: "docker", short: "Compose", topic: "docker", now: "One stack per service, every one of them in git." },
      { name: "Linux", icon: "linux", topic: "linux", now: "One Ubuntu box I run like production, because it is the only one I get paged for." },
      { name: "Traefik and Caddy", icon: "traefikproxy", short: "Traefik", topic: "caddy", now: "The edge and the origin of everything I self-host, including this page." },
      { name: "Tailscale and Headscale", icon: "tailscale", short: "Tailscale", topic: "tailscale", now: "The only way in for administration. The public SSH port takes only deploy keys that can do nothing but rsync into this site." },
      { name: "SOPS and age", icon: "key", short: "SOPS", topic: "sops", now: "Secrets encrypted in the repository, so the box is never the source of truth." },
      { name: "GitHub Actions", icon: "githubactions", topic: "ci-cd", now: `Every deploy here, and the ${silentDays} days I once spent not noticing one had stopped.` },
    ],
  },
  {
    group: "Front end",
    items: [
      { name: "TypeScript", icon: "typescript", topic: "typescript", wakatime: "TypeScript", now: "This site, and anything that reaches a browser." },
      { name: "Angular and NgRx", icon: "angular", short: "Angular", topic: "angular", now: "When the work reaches the front end. A generic NgRx store factory is the piece I would show." },
    ],
  },
];

/**
 * How the stack gets used, which is not part of the stack.
 *
 * Not a group in `skills`: these are not the same kind of noun as Redis and
 * Angular — nobody installs a habit — so they read as a sentence under the
 * diagram rather than another column of logos.
 */
export const practice: { name: string; topic?: TopicSlug; now: string }[] = [
  { name: "Observability", topic: "observability", now: "Structured logs, Grafana, and the habit of asking what this will look like at 3am before it is 3am." },
  { name: "Debugging production", topic: "debugging", now: "Distributed, job-driven systems, on a rotation. The fastest way I know to learn what a system does when nobody is watching." },
  { name: "Testing", now: "xUnit and Testcontainers. I wrote tests in university before anyone asked for them, which is either a virtue or a warning." },
  { name: "Self-hosting", topic: "self-hosting", now: "Everything above, on one box, defined in git and rebuildable from it." },
];

export type Job = {
  /** First month in the role, `"YYYY-MM"`. Read and printed only through lib/dates.ts. */
  start: string;
  /** Last month in the role, inclusive, `"YYYY-MM"`; `null` while it is current. */
  end: string | null;
  company: string;
  role: string;
  /** What the role was pointed at, when the title does not say. */
  focus?: string;
  location?: string;
  /** Remote, Hybrid, On-site. Its own field for the same reason as `shape`. */
  mode?: string;
  points: { text: string }[];
  /**
   * What the role was actually built with. This is the edge that makes a topic
   * page honest — without it a topic can only ever prove I have a side project,
   * never that I've been paid to use it.
   */
  topics: TopicSlug[];
  /**
   * Prints as title + dates only, no bullets. The role still appears in full on
   * screen — this is the compression that makes one A4 sheet possible, and it
   * is set explicitly rather than derived from position so that reordering the
   * list cannot silently gut a current role.
   */
  resumeCompact?: boolean;
  /**
   * How many bullets survive to paper. A number, not a positional CSS rule:
   * `:nth-child` counts DOM position, the roles are nested inside eras, and a
   * positional rule fails silently the moment the markup changes.
   */
  printBullets?: number;
};

/**
 * The CV as a journey, on screen only.
 *
 * A CV is a list of employers in reverse order, which is a format designed to
 * be skimmed by someone filtering forty people — and it throws away the only
 * thing that makes one person's five years different from another's: what went
 * wrong, and what changed because of it.
 *
 * So the screen gets eras. Each one holds the roles of its period, says what
 * the period was actually like, and names one obstacle. **In print all of this
 * prose disappears** and the job blocks it wraps print as an ordinary record —
 * same data, two densities, one page.
 *
 * Every claim below is dated and came out of my own record: commits, packages,
 * and messages I wrote at the time. Nothing here is a reconstruction, and
 * nothing that belongs to an employer is in it.
 */
export type Era = {
  slug: string;
  title: string;
  years: string;
  /** Companies whose roles belong to this era, matched on `Job.company`. */
  jobs: string[];
  body: string[];
  /** The thing that went wrong. One sentence, and it is not optional padding. */
  obstacle?: string;
};

export const eras: Era[] = [
  {
    slug: "production",
    title: "Production, and a box I get paged for",
    years: "2025 — now",
    jobs: ["Boerse Stuttgart Digital"],
    body: [
      "A white-label crypto trading platform, in .NET: trade and payment flows, reconciliation, the integrations either side of them, and the background jobs that hold it together. The estate is large enough that I onboarded by reading its tests rather than its code, which turned out to be the fastest map anyone had.",
      "The year taught me the parts that do not appear in a demo. A month on the rotation, which is the quickest way to learn what a system does when nobody is watching it. A release run end to end. By 2026 I was on the other side of the interview table.",
      "Alongside it, the homelab moved into git and became the busiest repository I own. That is also where Attest came from: I needed a validation library, the one that existed had been abandoned, so I forked it, fixed 197 of its defects in six days and published it. It is the only thing I have built that fails in public when I get it wrong.",
    ],
    obstacle:
      `My own migration moved the box, and the deploy kept reporting success for ${inWords(silentDays)} days while shipping nothing. I found it by accident, while adding a header.`,
  },
  {
    slug: "greenfield",
    title: "Greenfield, and learning to choose",
    years: "2024 — 2025",
    jobs: ["IT INNOVATIONS"],
    body: [
      "A .NET 9 backend from nothing: Clean Architecture, vertical-slice CQRS, a management module with Specification filters and FluentValidation, and on the front end a generic NgRx store factory and a DataTable that took dynamic templates. It is the work I would point at to show I can start something rather than only maintain it.",
      "It is also where I stopped taking whatever was offered. When it ended I wrote down — for myself, in a message to a friend — exactly which work suits me and which does not: integrations, parsers, CLI tools and data processing on .NET, yes; complex business logic in Python, no; anything without clear business rules, no. I have not deviated from that list since, and this site exists partly to say it out loud.",
    ],
  },
  {
    slug: "umbraco",
    title: "Legacy systems, and a year of my own clients",
    years: "2023 — 2024",
    jobs: ["UKAD", "Atlas Recruiting"],
    body: [
      "Umbraco, Optimizely and Azure: features across several .NET systems, legacy applications modernised, a VPN-to-Azure Identity migration tool. I got in on a take-home I put 348 commits into over eight days, with three rounds of feedback from someone who had no obligation to give any.",
      "When it ended I worked for myself for most of a year. A WordPress estate rescued while it was half down, Telegram bots, Python scrapers and parsers, sites in .NET, PHP and JS frameworks. None of it is on GitHub and none of it has a public URL I can show you — it was other people's businesses — but it is where the scraping and automation work in my side projects actually comes from.",
      `Then two months selling logistics over the phone to US clients, which I took deliberately rather than sit still. It is on this page for the same reason the ${inWords(silentDays)} days are: a record with the awkward parts removed is worth less than one without.`,
    ],
  },
  {
    slug: "first-jobs",
    title: "The first real tasks",
    years: "2021 — 2023",
    jobs: ["LetsData", "GlobalLogic"],
    body: [
      "A trainee programme, then legacy systems, then Angular and .NET on a new product. Four months after a lecture I was in a seat; eight months after that I recorded a voice note saying I was learning more than I ever had, because the tasks were real and somebody depended on them.",
      "In 2022 I wrote myself a plan — gRPC, SignalR, .NET 6, xUnit and AutoFixture, CI/CD, architecture books, a project of my own — and then moved city for the next job. The degree ran underneath all of it: I defended in June 2023, two and a half years into working full time.",
    ],
    obstacle:
      "Four months of applications before the next job, and it came from a mentor calling back rather than from anything I sent.",
  },
  {
    slug: "university",
    title: "Learning it in public",
    years: "2018 — 2021",
    jobs: [],
    body: [
      "It did not start at university. A year and a half before I sat the entrance exams I enrolled at Computer Academy STEP — evening courses, homework, marks — and that is where the question got settled. I defended it to a friend in 2019, before I had written anything anyone paid for: it is not a school, it is courses, and it gives you the basics of nearly every current language. It also meant the first years of the degree were easy, because someone had already explained most of it better.",
      "Then computer science at Petro Mohyla in Mykolaiv: C++, Java, a lexical analyser, a validator in TSQL, the usual coursework. What was not usual is where it went — by the second year everything I wrote went to GitHub, including the parts that embarrassed me in a lab report.",
      "The first public repository is a Unity test task from July 2020, and it is the one that settled the question: I liked the coding, not the games. Tests came before anyone asked for them — JUnit in a lab about a zoo, xUnit in a bank's take-home a year later — and the first CI I ever set up was three workflows on a repository that was one day old.",
    ],
  },
];

/** Source of truth for /about/, /cv/, /journey/, the JSON-LD and every topic page. Mirrors LinkedIn. */
export const experience: Job[] = [
  {
    start: "2025-08", end: null,
    company: "Boerse Stuttgart Digital",
    printBullets: 3,
    role: "Software Engineer",
    focus: "fintech / crypto trading",
    location: "Ukraine",
    mode: "Remote",
    topics: ["dotnet", "aspnet", "observability", "architecture"],
    points: [
      { text: "Build and maintain backend services in .NET / ASP.NET Core for a white-label crypto trading platform." },
      { text: "Own features end to end — domain logic, persistence, background jobs, and the observability around them." },
      { text: "Debug and fix production issues in distributed, job-driven systems." },
    ],
  },
  {
    start: "2024-12", end: "2025-06",
    company: "IT INNOVATIONS",
    printBullets: 2,
    role: "Software Engineer",
    location: "Kyiv",
    mode: "Hybrid",
    topics: ["dotnet", "aspnet", "angular", "typescript", "architecture"],
    points: [
      { text: "Led development of a greenfield .NET 9 backend using Clean Architecture and vertical-slice CQRS." },
      { text: "Delivered a management module with REST API, Specification filters, FluentValidation and FluentResults." },
      { text: "Built Angular features including a generic NgRx store factory and a reusable DataTable with dynamic templates." },
      { text: "Drove backend–frontend integration quality and mentored teammates on architecture." },
    ],
  },
  {
    start: "2024-09", end: "2024-10",
    company: "Atlas Recruiting",
    resumeCompact: true,
    role: "Sales Representative",
    location: "Kyiv",
    mode: "On-site",
    topics: [],
    points: [
      { text: "Worked directly with US clients and drivers on real-time logistics, negotiation and crisis decisions." },
      { text: "A short detour outside engineering; sharpened communication under pressure." },
    ],
  },
  {
    start: "2023-04", end: "2024-06",
    company: "UKAD",
    printBullets: 1,
    role: "Software Engineer",
    focus: "Umbraco / Optimizely / Azure",
    location: "Kyiv",
    mode: "Remote",
    topics: ["dotnet", "architecture"],
    points: [
      { text: "Delivered features across several Umbraco-based .NET systems." },
      { text: "Modernized legacy applications, improving stability and cutting issue turnaround." },
      { text: "Built a VPN-to-Azure Identity migration tool." },
      { text: "Applied CQRS and vertical-slice architecture in production codebases." },
    ],
  },
  {
    start: "2022-10", end: "2023-02",
    company: "LetsData",
    resumeCompact: true,
    role: "Junior Software Engineer",
    location: "Odessa",
    topics: ["angular", "dotnet"],
    points: [
      { text: "Built Angular UI and supported .NET backend work on a new product." },
      { text: "Implemented reusable components, forms and REST API integrations." },
    ],
  },
  {
    start: "2021-03", end: "2022-03",
    company: "GlobalLogic",
    resumeCompact: true,
    role: "Junior Software Engineer",
    location: "Mykolaiv",
    mode: "Remote",
    topics: ["dotnet"],
    points: [
      { text: "Completed the trainee program, then contributed to legacy system improvements." },
      { text: "Implemented features and fixes alongside cross-functional teams." },
    ],
  },
];

export const education = [
  {
    school: "Petro Mohyla Black Sea National University",
    degree: "Computer Science",
    when: "defended 2023",
    detail: "Mykolaiv, Ukraine",
    note: "Worked full time from the second year onward; the degree finished two and a half years into the first job.",
  },
  {
    school: "Computer Academy STEP",
    degree: "Programming",
    when: "2018 — 2020",
    detail: "Mykolaiv, Ukraine",
    note: "Enrolled a year and a half before university and kept going through the first year of it.",
  },
];

export type StackItem = {
  name: string;
  desc: string;
  /** Official project page. Renders as the word "site"; omit if there isn't one. */
  href?: string;
  /** Links the row to a topic page, when the thing is one. */
  topic?: TopicSlug;
};

/** Bump this when the stack below actually changes. Prints on /about/. */
export const usesUpdated = "2026-12";

/**
 * What I actually run, on /skills/.
 *
 * The test for a row is that I could be caught out by it: every service under
 * "the box" is defined in the homelab-gitops repo, every language under "day to
 * day" shows up in my own Wakapi, and the editor split is measured rather than
 * remembered. Nothing aspirational, nothing I used once.
 *
 * What is deliberately NOT here: versions, ports, hostnames, and the rest of
 * the containers on that machine. Naming a dozen mainstream services is an
 * explanation; enumerating the whole stack with versions is a CVE list for a
 * box whose address is already public. Same rule as gen-status.sh.
 *
 * No languages either: those are in `skills`, and a list cannot be evidence and
 * a restatement of another list at the same time. Nothing here expires in
 * public (ADR 0002); it is what the measured hours were measured on.
 */
export const uses: { group: string; items: StackItem[] }[] = [
  {
    group: "The box",
    items: [
      { name: "OVH dedicated server", topic: "hetzner", href: "https://www.ovhcloud.com/en/bare-metal/rise/", desc: "One RISE-3 in Warsaw, called nickel. Most stacks below run on it; it replaced a Hetzner VPS in Nuremberg." },
      { name: "Traefik", href: "https://traefik.io/traefik/", desc: "The public edge. It decides what the internet is allowed to reach." },
      { name: "Caddy", topic: "caddy", href: "https://caddyserver.com", desc: "Behind Traefik, serving this page as plain files." },
      { name: "Tailscale + Headscale", topic: "tailscale", href: "https://headscale.net", desc: "Self-hosted control plane for a private mesh, and the only way in for administration. Public SSH takes only deploy keys that can do nothing but rsync into this site." },
      { name: "Docker Compose", topic: "docker", href: "https://docs.docker.com/compose/", desc: "One stack per directory, every one of them in git." },
      { name: "SOPS + age", topic: "sops", href: "https://github.com/getsops/sops", desc: "Secrets encrypted in the repo. The box is not the source of truth." },
      { name: "Grafana", topic: "grafana", href: "https://grafana.com", desc: "Enough dashboards to answer “is it up”, not enough to become a hobby." },
      { name: "Postgres + TimescaleDB", topic: "postgres", href: "https://www.timescale.com", desc: "One database per stack. The health data is a hypertable." },
      { name: "Qdrant", href: "https://qdrant.tech", desc: "Vector index over seven years of chat history, and what Chronicle was built to replace." },
      { name: "Wakapi", href: "https://wakapi.dev", desc: "Self-hosted WakaTime. Where the editor hours on this page come from." },
      { name: "Vaultwarden", href: "https://github.com/dani-garcia/vaultwarden", desc: "Bitwarden-compatible vault, self-hosted." },
      { name: "AdGuard Home", href: "https://adguard.com/adguard-home/overview.html", desc: "Network-wide DNS and tracker filtering." },
    ],
  },
  {
    group: "Editor & terminal",
    items: [
      { name: "Claude Code", href: "https://claude.com/claude-code", desc: "Most of my measured editor time, which was not the plan and is now the fact." },
      { name: "JetBrains Rider", href: "https://www.jetbrains.com/rider/", desc: "Anything with a .sln. The debugger is the whole reason." },
      { name: "VS Code", href: "https://code.visualstudio.com", desc: "Everything else — TypeScript, markdown, config." },
      { name: "MCP", href: "https://modelcontextprotocol.io", desc: "How the assistant reaches my own data instead of guessing at it." },
    ],
  },
];

/**
 * What has my attention, on /about/. Edit the date whenever this changes.
 *
 * A short list on a page someone is already reading beats a route that has to
 * justify its own freshness, and nothing here expires in public (ADR 0002).
 */
export const now = {
  updated: "2026-12-02",
  items: [
    {
      label: "Work",
      text: "Backend services for a crypto trading platform at Boerse Stuttgart Digital.",
    },
    {
      label: "Building",
      text: "chargehand — sending questions about a codebase to coding agents, and checking every citation they come back with.",
    },
    {
      label: "Homelab",
      text: "One dedicated box in Warsaw, every service defined in git, rebuildable from nothing.",
    },
    {
      label: "Writing",
      text: "More of it. The site has been easier to build than to fill.",
    },
  ],
};
