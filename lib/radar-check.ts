/**
 * Pure stack matcher for the radar: parses a pasted csproj, package.json,
 * package-lock.json or compose.yaml, compares installed versions against each
 * entry's `affects` ranges and returns the matching fixes. No fs, no network,
 * no DOM; the browser and tests call the same functions.
 */
import type { Affect, AffectEcosystem, RadarEntry } from "./radar";

export type StackItem = { ecosystem: AffectEcosystem; name: string; version: string };
export type ManifestKind = "nuget" | "npm" | "compose" | "unknown";

export type RadarHit = {
  entry: Pick<RadarEntry, "name" | "ring" | "quadrant" | "reason" | "result" | "since">;
  affect: Affect;
  installed: StackItem;
};

type Nums = number[];

function parseVersion(v: string): Nums | null {
  const m = String(v).trim().match(/^v?(\d+(?:\.\d+){0,3})/i);
  if (!m) return null;
  return m[1].split(".").map((n) => Number(n));
}

function cmp(a: Nums, b: Nums): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** Whether a concrete version string falls inside one comparator group (`>=1.0.0 <2.0.0`). */
function inGroup(version: Nums, group: string): boolean {
  const tokens = group.trim().match(/(?:[<>]=?|=)?\s*[v^~]?\d+(?:\.\d+){0,3}(?:-[0-9A-Za-z.-]+)?|\*/g);
  if (!tokens) return false;
  for (const raw of tokens) {
    const t = raw.replace(/\s+/g, "");
    if (t === "*") continue;
    const m = t.match(/^(<=|>=|<|>|=)?[\^~]?(v?\d+(?:\.\d+){0,3})/);
    if (!m) return false;
    const want = parseVersion(m[2]);
    if (!want) return false;
    const op = m[1] ?? "=";
    const c = cmp(version, want);
    if (op === ">=" && c < 0) return false;
    if (op === ">" && c <= 0) return false;
    if (op === "<=" && c > 0) return false;
    if (op === "<" && c >= 0) return false;
    if (op === "=" && c !== 0) return false;
  }
  return true;
}

/** A version satisfies an affected range when any `||` group matches. */
export function satisfies(version: string, range: string): boolean {
  const v = parseVersion(version);
  if (!v) return false;
  return String(range)
    .split("||")
    .some((group) => inGroup(v, group));
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function versionFromSpec(spec: string): string | null {
  const m = String(spec).match(/v?(\d+(?:\.\d+){0,3})/);
  return m ? m[1] : null;
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) out[m[1].toLowerCase()] = m[2];
  return out;
}

export function parseCsproj(text: string): StackItem[] {
  const out: StackItem[] = [];
  for (const m of text.matchAll(/<(?:PackageReference|PackageVersion)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:PackageReference|PackageVersion)>)/g)) {
    const a = attrs(m[1]);
    const name = a.include ?? a.update;
    const version = a.version ?? m[2]?.match(/<Version>\s*([^<]+?)\s*<\/Version>/i)?.[1] ?? null;
    if (!name || !version) continue;
    const v = versionFromSpec(version);
    if (v) out.push({ ecosystem: "nuget", name, version: v });
  }
  return out;
}

export function parsePackageJson(text: string): StackItem[] {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return [];
  }
  if (!doc || typeof doc !== "object") return [];
  const d = doc as Record<string, unknown>;
  const out: StackItem[] = [];
  const add = (deps: unknown) => {
    if (!deps || typeof deps !== "object") return;
    for (const [name, spec] of Object.entries(deps as Record<string, unknown>)) {
      if (typeof spec === "string") {
        const v = versionFromSpec(spec);
        if (v) out.push({ ecosystem: "npm", name, version: v });
      } else if (spec && typeof spec === "object") {
        // package-lock v1 nests an object with an installed `version` per dependency.
        const v = versionFromSpec(String((spec as Record<string, unknown>).version ?? ""));
        if (v) out.push({ ecosystem: "npm", name, version: v });
      }
    }
  };
  for (const key of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) add(d[key]);
  // package-lock.json v2/v3: the resolved exact versions live under packages.
  if (d.packages && typeof d.packages === "object") {
    for (const [path, meta] of Object.entries(d.packages as Record<string, unknown>)) {
      if (!path || !meta || typeof meta !== "object") continue;
      const at = path.lastIndexOf("node_modules/");
      if (at < 0) continue;
      const name = path.slice(at + "node_modules/".length);
      const version = (meta as Record<string, unknown>).version;
      if (!name || typeof version !== "string") continue;
      const v = versionFromSpec(version);
      if (v) out.push({ ecosystem: "npm", name, version: v });
    }
  }
  return out;
}

export function parseCompose(text: string): StackItem[] {
  const out: StackItem[] = [];
  for (const m of text.matchAll(/^\s*image:\s*["']?([^\s"'#]+)["']?/gm)) {
    let image = m[1];
    image = image.replace(/@sha256:[0-9a-f]+$/i, "");
    const lastSlash = image.lastIndexOf("/");
    const repoPart = lastSlash >= 0 ? image.slice(lastSlash + 1) : image;
    const colon = repoPart.lastIndexOf(":");
    const rawName = colon >= 0 ? repoPart.slice(0, colon) : repoPart;
    const tag = colon >= 0 ? repoPart.slice(colon + 1) : "latest";
    if (!rawName) continue;
    const v = versionFromSpec(tag);
    if (v) out.push({ ecosystem: "docker", name: normalizeName(rawName), version: v });
  }
  return out;
}

/** Detect the manifest from its file name, then its shape; returns parsed stack items. */
export function parseManifest(text: string, filename = ""): { kind: ManifestKind; packages: StackItem[] } {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csproj") || lower.endsWith(".props") || lower.endsWith(".targets")) {
    return { kind: "nuget", packages: parseCsproj(text) };
  }
  if (lower.endsWith("package.json") || lower.endsWith("package-lock.json") || lower.endsWith("npm-shrinkwrap.json")) {
    return { kind: "npm", packages: parsePackageJson(text) };
  }
  if (/\.(ya?ml)$/.test(lower) || lower.endsWith("compose")) {
    return { kind: "compose", packages: parseCompose(text) };
  }
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    const packages = parsePackageJson(text);
    return { kind: packages.length ? "npm" : "unknown", packages };
  }
  if (/<Project\b/i.test(trimmed) || /<(?:PackageReference|PackageVersion)\b/i.test(trimmed)) {
    return { kind: "nuget", packages: parseCsproj(text) };
  }
  if (/^\s*image:\s/m.test(text)) return { kind: "compose", packages: parseCompose(text) };
  return { kind: "unknown", packages: [] };
}

/** Match parsed stack items against the entries' `affects`; one hit per entry+installed package. */
export function checkStack(
  stack: StackItem[],
  entries: Pick<RadarEntry, "name" | "ring" | "quadrant" | "reason" | "result" | "since" | "affects">[],
): RadarHit[] {
  const hits: RadarHit[] = [];
  const seen = new Set<string>();
  for (const item of stack) {
    for (const entry of entries) {
      for (const affect of entry.affects ?? []) {
        if (affect.ecosystem !== item.ecosystem) continue;
        if (normalizeName(affect.name) !== normalizeName(item.name)) continue;
        if (!satisfies(item.version, affect.affected)) continue;
        const key = `${entry.name}|${affect.name}|${affect.affected}|${item.version}`;
        if (seen.has(key)) continue;
        seen.add(key);
        hits.push({
          entry: {
            name: entry.name,
            ring: entry.ring,
            quadrant: entry.quadrant,
            reason: entry.reason,
            result: entry.result,
            since: entry.since,
          },
          affect,
          installed: item,
        });
      }
    }
  }
  return hits;
}

export function checkManifest(
  text: string,
  filename: string,
  entries: Pick<RadarEntry, "name" | "ring" | "quadrant" | "reason" | "result" | "since" | "affects">[],
): { kind: ManifestKind; packages: StackItem[]; hits: RadarHit[] } {
  const parsed = parseManifest(text, filename);
  return { ...parsed, hits: checkStack(parsed.packages, entries) };
}
