/**
 * What the Shop, Partner and home pages say that no build can measure: the
 * product copy and states. Figures that move (commits, downloads, pull requests)
 * come from public/live.json (lib/live.ts), stamped with when they were read,
 * or from /status.json for the box.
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
  /** Public repository slug, when one exists; last commit comes from live.json. */
  repo?: string;
  key: { label: string; href: string };
};


export const PRODUCTS: Product[] = [
  {
    id: "checker",
    repo: "levelset",
    name: "Agent-ready checker",
    host: "check.hrabovskyi.online",
    state: "building",
    usage: "Public repo (Levelset) · not deployed",
    free: "Web check, GitHub Action",
    paid: "API, pay per call over x402 · price not set",
    body: "Paste an address and see which agent doors the site has open, which are missing, and what each one would take. The code is public as Levelset: a web page, an API, an MCP tool and a GitHub Action. No hosted version yet.",
    key: { label: "Open", href: "https://github.com/Egoushka/levelset" },
  },
  {
    id: "webmcp",
    repo: "handrail",
    name: "WebMCP for ASP.NET and Blazor",
    host: "NuGet library",
    state: "parked",
    usage: "public preview, not on NuGet",
    free: "The whole library",
    paid: "nothing paid planned",
    body: "Mark a C# method and it shows up as a WebMCP tool the visitor's agent can call, with the schema generated from your C# types. The code is public as handrail, a preview.",
    key: { label: "Open", href: "https://github.com/Egoushka/handrail" },
  },
  {
    id: "chargehand",
    repo: "chargehand",
    name: "chargehand hosted",
    host: "chargehand.hrabovskyi.online",
    state: "coming",
    usage: "self-hosted · one user (me)",
    free: "Self-hosted, source available (FSL-1.1-ALv2)",
    paid: "Hosted runs · price not set",
    body: "The orchestrator runs today from the CLI, over HTTP and over MCP. Hosted means the runners, sandboxes and model routing run on my box instead of yours.",
    key: { label: "Where it will live", href: "https://chargehand.hrabovskyi.online" },
  },
  {
    id: "x402",
    repo: "x402-mcp-dotnet",
    name: "x402 .NET kit",
    host: "github.com/Egoushka/x402-mcp-dotnet",
    state: "building",
    usage: "0 paying agents · not released",
    free: "Library, Sample server",
    paid: "nothing paid planned",
    body: "Middleware for paid MCP tool calls over HTTP 402. Settlement happens only after the tool succeeds. Conformance runs in CI against x402-conformance-svm 1.6.0.",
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
    key: { label: "Where it will live", href: "https://touchstone.hrabovskyi.online" },
  },
  {
    id: "attest",
    repo: "attest",
    name: "Attest",
    host: "nuget.org/packages/Attest",
    state: "rebuilding",
    usage: "NuGet library · rebuild in progress",
    free: "The whole library",
    paid: "free, by design",
    body: "A fork of CountryValidator with 197 of its defects fixed. 1.2.1 is on NuGet and works; the next version is being rebuilt from the rules up.",
    key: { label: "Open", href: "https://www.nuget.org/packages/Attest" },
  },
  {
    id: "oura",
    repo: "oura-platform",
    name: "oura-platform",
    host: "github.com/Egoushka/oura-platform",
    state: "building",
    usage: "self-hosted · one user (me)",
    free: "Self-hosted, open source",
    paid: "nothing paid planned",
    body: "Self-hosted: OAuth ingestion into Postgres with TimescaleDB, three Grafana dashboards the Oura app cannot draw, and an MCP server over the warehouse.",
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



/** Fixed-locale date, so server and client print the same string. */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
  return `${d.getUTCDate()} ${m}`;
}

export const CHANNELS = [
  { id: "cobuild", icon: "users", name: "Co-build", text: "A co-builder for the Levelset GitHub Action or the handrail WebMCP library. Shared repo, shared credit, a written split." },
  { id: "integrate", icon: "plug", name: "Integrate", text: "A team with an API that agents should be able to call and pay for. I wire x402 and MCP into it." },
  { id: "distribute", icon: "megaphone", name: "Distribute", text: "Someone who already reaches .NET shops or agent builders. Revenue share per product, agreed first." },
  { id: "use", icon: "message", name: "Use it honestly", text: "Early users of the free tiers who tell me what is wrong. No payment, no contract." },
] as const;
