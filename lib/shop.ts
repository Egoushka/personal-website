/**
 * What the Shop, Partner and home pages say that no build can measure: the
 * products, the self-check and the figures read from GitHub by hand. Each block
 * carries the date it was read; nothing here is live. The box's own figures
 * come from /status.json (lib/status.ts) and these are only the dated fallback
 * shown before it answers, or when it is missing.
 *
 * Safe to import from a client component: no build-time reads, no `cn`.
 */

/** When the figures below were read. */
export const READ_AT = "2026-12-02T02:36:00Z";
export const READ_DATE = "2026-12-02";

export type ProductState = "coming" | "building" | "rebuilding" | "parked";

export type Product = {
  id: string;
  name: string;
  host: string;
  state: ProductState;
  usage: string;
  free: string;
  paid: string;
  body: string;
  last: { label: string; href: string; at: string } | null;
  key: { label: string; href: string };
};

export const commitUrl = (repo: string, sha: string) => `https://github.com/Egoushka/${repo}/commit/${sha}`;

export const PRODUCTS: Product[] = [
  {
    id: "checker",
    name: "Agent-ready checker",
    host: "check.hrabovskyi.online",
    state: "building",
    usage: "Public repo (Levelset) · not deployed",
    free: "Web check, GitHub Action",
    paid: "API, pay per call over x402 · price not set",
    body: "Paste an address and see which agent doors the site has open, which are missing, and what each one would take. The code is public as Levelset: a web page, an API, an MCP tool and a GitHub Action. No hosted version yet.",
    last: null,
    key: { label: "Open", href: "https://github.com/Egoushka/levelset" },
  },
  {
    id: "webmcp",
    name: "WebMCP for ASP.NET and Blazor",
    host: "NuGet library",
    state: "parked",
    usage: "0 installs · public preview, not on NuGet",
    free: "The whole library",
    paid: "nothing paid planned",
    body: "Mark a C# method and it shows up as a WebMCP tool the visitor's agent can call, with the schema generated from your C# types. The code is public as handrail, a preview.",
    last: null,
    key: { label: "Open", href: "https://github.com/Egoushka/handrail" },
  },
  {
    id: "chargehand",
    name: "chargehand hosted",
    host: "chargehand.hrabovskyi.online",
    state: "coming",
    usage: "1 user (me) · v0.19.38 self-hosted",
    free: "Self-hosted, source available (FSL-1.1-ALv2)",
    paid: "Hosted runs · price not set",
    body: "The orchestrator runs today from the CLI, over HTTP and over MCP. Hosted means the runners, sandboxes and model routing run on my box instead of yours.",
    last: {
      label: "chargehand/commit/94898a7 ci: pin CodeQL actions to one version, retry the NuGet push, add Dependabot cooldown",
      href: commitUrl("chargehand", "94898a7"),
      at: "2026-12-02T01:30:35Z",
    },
    key: { label: "Where it will live", href: "https://chargehand.hrabovskyi.online" },
  },
  {
    id: "x402",
    name: "x402 .NET kit",
    host: "github.com/Egoushka/x402-mcp-dotnet",
    state: "building",
    usage: "0 paying agents · not released",
    free: "Library, Sample server",
    paid: "nothing paid planned",
    body: "Middleware for paid MCP tool calls over HTTP 402. Settlement happens only after the tool succeeds. Conformance runs in CI against x402-conformance-svm 1.6.0.",
    last: {
      label: "x402-mcp-dotnet/commit/147cb80 ci: keep skipping owner PRs in agent-checks",
      href: commitUrl("x402-mcp-dotnet", "147cb80"),
      at: "2026-12-02T01:03:20Z",
    },
    key: { label: "Open", href: "/projects/x402-mcp-dotnet/" },
  },
  {
    id: "touchstone",
    name: "touchstone",
    host: "touchstone.hrabovskyi.online",
    state: "coming",
    usage: "0 users · private repo, research stage",
    free: "Core checks, locally",
    paid: "Large schemas, CI reports · price not set",
    body: "A migration that compiles can still answer differently: trailing spaces, collation, rounding, NULL ordering. touchstone replays your queries on both and lists every row that changed.",
    last: null,
    key: { label: "Where it will live", href: "https://touchstone.hrabovskyi.online" },
  },
  {
    id: "attest",
    name: "Attest",
    host: "nuget.org/packages/Attest",
    state: "rebuilding",
    usage: "769 NuGet downloads · v1.2.1",
    free: "The whole library",
    paid: "free, by design",
    body: "A fork of CountryValidator with 197 of its defects fixed. 1.2.1 is on NuGet and works; the next version is being rebuilt from the rules up.",
    last: {
      label: "attest/commit/57fabd3 ci: call the shared reusables (Egoushka/ci@v1)",
      href: commitUrl("attest", "57fabd3"),
      at: "2026-12-02T00:49:08Z",
    },
    key: { label: "Open", href: "https://www.nuget.org/packages/Attest" },
  },
  {
    id: "oura",
    name: "oura-platform",
    host: "github.com/Egoushka/oura-platform",
    state: "building",
    usage: "3 of 8 stages done · 1 user (me)",
    free: "Self-hosted, open source",
    paid: "nothing paid planned",
    body: "Self-hosted: OAuth ingestion into Postgres with TimescaleDB, three Grafana dashboards the Oura app cannot draw, and an MCP server over the warehouse.",
    last: {
      label: "oura-platform/commit/e1ee66a docs: give the MCP guide page its own order",
      href: commitUrl("oura-platform", "e1ee66a"),
      at: "2026-12-02T02:02:45Z",
    },
    key: { label: "Open", href: "/projects/oura-platform/" },
  },
];

export const STATE_COUNTS = {
  rebuilding: PRODUCTS.filter((p) => p.state === "rebuilding").length,
  building: PRODUCTS.filter((p) => p.state === "building").length,
  parked: PRODUCTS.filter((p) => p.state === "parked").length,
  coming: PRODUCTS.filter((p) => p.state === "coming").length,
};
export const STATE_NOTE = `${STATE_COUNTS.rebuilding} rebuilding, ${STATE_COUNTS.building} building, ${STATE_COUNTS.parked} parked, ${STATE_COUNTS.coming} coming`;

/** The box's figures as last read, shown until /status.json answers or when it cannot. */
export const BOX_FALLBACK = { generated: READ_AT, containers: 178, unhealthy: 0, uptimeDays: 0 };

/** Coding time as last read; the file does not state a period, so none is claimed. */
export const CODING_FALLBACK = {
  hours: 160,
  editor: "Claude",
  editorPercent: 87,
  languages: [
    { name: "Markdown", hours: 67.4, percent: 42 },
    { name: "Unknown", hours: 22.1, percent: 14 },
    { name: "C#", hours: 21.1, percent: 13 },
    { name: "Python", hours: 10.3, percent: 6 },
    { name: "Text", hours: 8.9, percent: 6 },
  ],
};

export const ATTEST_FALLBACK = { version: "1.2.1", downloads: 769 };

/** GitHub, read by hand on READ_DATE. */
export const CHARGEHAND = { prs: 787, version: "0.19.38" };

export type FeedItem = { repo: string; sha: string; message: string; at: string };

/** Public commits, newest first, read on READ_DATE. */
export const FEED: FeedItem[] = [
  { repo: "oura-platform", sha: "e1ee66a", message: "docs: give the MCP guide page its own order", at: "2026-12-02T02:02:45Z" },
  { repo: "chargehand", sha: "94898a7", message: "ci: pin CodeQL actions to one version, retry the NuGet push, add Dependabot cooldown", at: "2026-12-02T01:30:35Z" },
  { repo: "x402-mcp-dotnet", sha: "147cb80", message: "ci: keep skipping owner PRs in agent-checks", at: "2026-12-02T01:03:20Z" },
  { repo: "attest", sha: "57fabd3", message: "ci: call the shared reusables (Egoushka/ci@v1)", at: "2026-12-02T00:49:08Z" },
  { repo: "chargehand", sha: "8e2c622", message: "chore: night shift: an off-hours slot in the issue sweep schedule", at: "2026-12-01T23:45:12Z" },
  { repo: "chargehand", sha: "4583a0c", message: "feat(bench): bench-arms/v1 file and --arms, unbuilt arms listed not faked", at: "2026-12-01T16:01:58Z" },
];


/** Fixed-locale date, so server and client print the same string. */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
  return `${d.getUTCDate()} ${m}`;
}

export type CheckRow = { name: string; target: string; code: string; ok: boolean; na?: boolean; note: string };

/** This site, fetched by hand against the built site on READ_DATE. */
export const SELF_CHECK: CheckRow[] = [
  { name: "llms.txt", target: "/llms.txt", code: "404", ok: false, note: "No llms.txt. An agent gets the HTML and has to guess." },
  { name: "MCP discovery", target: "/.well-known/mcp.json", code: "404", ok: false, note: "No MCP server is advertised." },
  { name: "WebMCP tools", target: "document.modelContext", code: "5 tools", ok: true, note: "search_site, list_posts, get_post, get_status and contact, registered for a browser agent." },
  { name: "x402", target: "HTTP 402 on a paid route", code: "none", ok: false, na: true, note: "Nothing is for sale here, so nothing answers 402. Not applicable to this site." },
  { name: "robots.txt", target: "/robots.txt", code: "200", ok: true, note: "Present." },
  { name: "sitemap", target: "/sitemap.xml", code: "200", ok: true, note: "Present." },
  { name: "feed", target: "/feed.xml", code: "200", ok: true, note: "Present." },
];

export const CHANNELS = [
  { id: "cobuild", icon: "users", name: "Co-build", text: "A co-builder for the Levelset GitHub Action or the handrail WebMCP library. Shared repo, shared credit, a written split." },
  { id: "integrate", icon: "plug", name: "Integrate", text: "A team with an API that agents should be able to call and pay for. I wire x402 and MCP into it." },
  { id: "distribute", icon: "megaphone", name: "Distribute", text: "Someone who already reaches .NET shops or agent builders. Revenue share per product, agreed first." },
  { id: "use", icon: "message", name: "Use it honestly", text: "Early users of the free tiers who tell me what is wrong. No payment, no contract." },
] as const;
