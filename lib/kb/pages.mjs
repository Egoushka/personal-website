// Visitor-facing KB pages built from the vendored Attest copy. The route and
// sitemap both read from here, so no page is listed that is not built and no
// page is built from a second parser. Plain JavaScript, like the rest of lib/kb.
import fs from "node:fs";
import path from "node:path";
import { parseCoverage, KIND_SLUGS } from "./coverage.mjs";
import { buildLeaves } from "./manifest.mjs";
import { provenanceIds } from "./manifest.mjs";
import { readRollout, enabledKinds } from "./rollout.mjs";

const SET = "attest";
const DIR = path.join("content", "kb", SET);
const KIND_ORDER = ["nationalid", "taxcode", "company", "vat", "postalcode"];
const KIND_NAMES = {
  nationalid: "National identity number",
  taxcode: "Personal tax code",
  company: "Company number",
  vat: "VAT number",
  postalcode: "Postal code",
};

const SOURCE_WORD = {
  A: "Authority",
  L: "Law",
  O: "Oecd",
  R: "ReferenceImplementation",
  S: "Secondary",
};
const SOURCE_KIND_LABEL = {
  A: "Authority",
  L: "Law",
  O: "OECD",
  R: "Reference implementation",
  S: "Secondary",
};
const PROVENANCE_LABEL = {
  Authority: "Authority",
  Law: "Law",
  Oecd: "OECD",
  ReferenceImplementation: "Reference implementation",
  Secondary: "Secondary",
};

export const VERDICTS = {
  Full: {
    meaning: "The validator checks the published format and the check digits or checksums the rule includes.",
    caller: "A pass means the value is well formed; it does not prove the number is registered.",
  },
  FormatOnly: {
    meaning: "The validator checks the published format only; it does not apply a check digit or checksum.",
    caller: "A pass means the shape is plausible; the value's remaining digits are not verified.",
  },
  NotApplicable: {
    meaning: "This kind of identifier does not exist for this country, so there is nothing to validate.",
    caller: "Calls return Not supported because the kind is not part of the country's identifiers.",
  },
  NotCovered: {
    meaning: "No validator is implemented for this identifier kind in this country.",
    caller: "Calls return Not supported because no rule is implemented for the kind.",
  },
  NotPublished: {
    meaning: "The authority does not publish a rule for this identifier, so no validator can apply one.",
    caller: "Calls return Not supported because no published rule is available.",
  },
};

const VERDICT_ORDER = ["Full", "FormatOnly", "NotApplicable", "NotCovered", "NotPublished"];

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code) {
  const upper = String(code).toUpperCase();
  const name = regionNames.of(upper);
  return name && name !== upper ? name : upper;
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

function readProvenance(text) {
  const byId = new Map();
  for (const line of text.split("\n")) {
    if (!line.startsWith("S\t")) continue;
    const [, ids, authority, url, title, accessed, sourcekind] = line.split("\t");
    for (const id of provenanceIds(ids)) {
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push({ authority, url, title, accessed, sourcekind });
    }
  }
  return byId;
}

function enrichSources(row, provenance) {
  const remaining = [...(provenance ?? [])];
  return row.sources.map((source) => {
    const word = SOURCE_WORD[source.kind];
    const normalizedHost = source.host.replace(/^www\./i, "").toLowerCase();
    let index = remaining.findIndex(
      (item) =>
        item.authority === source.authority &&
        item.sourcekind === word &&
        hostOf(item.url) === normalizedHost,
    );
    if (index < 0) {
      index = remaining.findIndex(
        (item) => item.authority === source.authority && item.sourcekind === word,
      );
    }
    if (index < 0) index = remaining.findIndex((item) => item.authority === source.authority);
    if (index < 0) {
      throw new Error(`No provenance row for ${row.id} source ${source.authority}`);
    }
    const [item] = remaining.splice(index, 1);
    return {
      authority: source.authority,
      host: source.host,
      kind: source.kind,
      kindLabel: SOURCE_KIND_LABEL[source.kind] ?? source.kind,
      url: item.url,
      title: item.title,
      accessed: item.accessed,
      sourceKind: PROVENANCE_LABEL[item.sourcekind] ?? item.sourcekind,
    };
  });
}

function readIssues(text) {
  const map = new Map();
  let current = null;
  for (const raw of text.split("\n")) {
    const start = /^- \*\*(KI-[A-Z0-9]+-\d+)\*\*\s*(.*)$/.exec(raw);
    if (start) {
      current = { id: start[1], title: start[2].trim(), details: [] };
      map.set(current.id, current);
      continue;
    }
    if (!current) continue;
    if (raw.trim() === "") continue;
    if (!/^\s/.test(raw)) {
      current = null;
      continue;
    }
    const line = raw.trim();
    const detail = /^- \*([^*]+):\*\s*(.*)$/.exec(line);
    if (detail) {
      current.details.push({ label: detail[1], text: detail[2].trim() });
    } else if (current.details.length > 0) {
      const last = current.details[current.details.length - 1];
      last.text = `${last.text} ${line}`.trim();
    } else {
      current.details.push({ label: "", text: line });
    }
  }
  return map;
}

function readCorpus(corpusDir) {
  const map = new Map();
  if (!fs.existsSync(corpusDir)) return map;
  for (const file of fs.readdirSync(corpusDir).filter((name) => name.endsWith(".tsv")).sort()) {
    const id = file.slice(0, -4);
    const vectors = [];
    for (const line of fs.readFileSync(path.join(corpusDir, file), "utf8").split("\n")) {
      if (!line.trim() || line.startsWith("#")) continue;
      const cols = line.split("\t");
      if (cols.length < 7) throw new Error(`corpus/${file}: expected 7 columns`);
      vectors.push({
        value: cols[0],
        verdict: cols[1],
        reason: cols[2],
        normalized: cols[3],
        formatted: cols[4],
        origin: cols[5],
        note: cols.slice(6).join("\t"),
      });
    }
    map.set(id, vectors);
  }
  return map;
}

function readReadme(text) {
  const lines = text.split("\n").map((line) => line.trim());
  const install = lines.find((line) => line === "dotnet add package Attest");
  if (!install) throw new Error("README.md: no install line for Attest");
  const calls = lines.filter((line) => /^ValidationResult result = validator\./.test(line));
  const call = calls.find((line) => line.includes("ValidateVAT(")) ?? calls[0];
  if (!call) throw new Error("README.md: no call line for the validator");
  return { install, call };
}

function sortByKind(a, b) {
  return KIND_ORDER.indexOf(a.slug) - KIND_ORDER.indexOf(b.slug);
}

function build() {
  const dir = path.join(process.cwd(), DIR);
  if (!fs.existsSync(path.join(dir, "MANIFEST.json"))) {
    return {
      manifest: { repo: "", commit: "", lastmod: "" },
      pages: [],
      root: null,
      setHub: null,
      countryHubs: [],
      leaves: [],
      byKey: new Map(),
      sitemap: [],
    };
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "MANIFEST.json"), "utf8"));
  const coverageText = fs.readFileSync(path.join(dir, "COVERAGE.md"), "utf8");
  const { rows } = parseCoverage(coverageText);
  const provenance = readProvenance(fs.readFileSync(path.join(dir, "Provenance.tsv"), "utf8"));
  const issues = readIssues(fs.readFileSync(path.join(dir, "KNOWN-ISSUES.md"), "utf8"));
  const corpus = readCorpus(path.join(dir, "corpus"));
  const readme = readReadme(fs.readFileSync(path.join(dir, "README.md"), "utf8"));

  const rollout = readRollout(process.cwd());
  const kinds = enabledKinds(rollout, SET);
  const enabledKindSet = new Set(kinds);
  const rawLeaves = buildLeaves(coverageText, manifest, kinds);
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const rawLeafById = new Map(rawLeaves.map((leaf) => [leaf.id, leaf]));
  const rowsByCountry = new Map();
  for (const row of rows) {
    if (!row.country) continue;
    if (!rowsByCountry.has(row.country)) rowsByCountry.set(row.country, []);
    rowsByCountry.get(row.country).push(row);
  }

  const manifestLastmods = Object.values(manifest.ids).map((entry) => entry.lastmod).sort();
  const latestManifest = manifestLastmods.at(-1) ?? "";

  // Build the leaf records first, so the hubs and the shared-source links can
  // point at the pages this same build renders.
  const builtLeaves = rawLeaves
    .filter((leaf) => leaf.enabled)
    .map((leaf) => {
      const row = rowById.get(leaf.id);
      const country = leaf.country.toLowerCase();
      const countryDisplay = countryName(leaf.country);
      const hubUrl = `/kb/attest/${country}/`;
      const url = `${hubUrl}${leaf.kind}/`;
      const sources = enrichSources(row, provenance.get(leaf.id));
      const gaps = leaf.gaps.map((id) => {
        const block = issues.get(id);
        if (!block) throw new Error(`KNOWN-ISSUES.md: no entry for ${id}`);
        return block;
      });
      const verdict = VERDICTS[leaf.verdict] ?? {
        meaning: "Coverage verdict recorded in Attest's generated coverage table.",
        caller: "See the source data for the call behavior.",
      };
      return {
        type: "leaf",
        key: `attest/${country}/${leaf.kind}`,
        segments: ["attest", country, leaf.kind],
        url,
        id: leaf.id,
        name: leaf.name,
        title: leaf.name,
        description: `${leaf.name}: ${leaf.verdict} coverage, ${leaf.gaps.length} known gap(s) and ${sources.length} cited source(s) in Attest.`,
        countryCode: leaf.country,
        country,
        countryName: countryDisplay,
        kind: leaf.kind,
        kindLabel: KIND_NAMES[leaf.kind] ?? leaf.kind,
        verdict: leaf.verdict,
        verdictMeaning: verdict.meaning,
        verdictCaller: verdict.caller,
        sources,
        gaps,
        nfp: {
          raw: leaf.nfp,
          normalize: leaf.nfp[0] === "y",
          format: leaf.nfp[1] === "y",
          parse: leaf.nfp[2] === "y",
        },
        rev: leaf.rev,
        vectors: corpus.get(leaf.id) ?? [],
        readme,
        hubUrl,
        hubName: `${countryDisplay} identifiers`,
        indexable: leaf.indexable,
        reasons: leaf.reasons,
        groupSize: leaf.groupSize,
        evidence: leaf.evidence,
        lastmod: leaf.lastmod,
        commit: manifest.commit,
        repo: manifest.repo,
        sameSource: [],
        siblingKinds: [],
      };
    });

  const builtById = new Map(builtLeaves.map((leaf) => [leaf.id, leaf]));
  const builtByCountry = new Map();
  for (const leaf of builtLeaves) {
    if (!builtByCountry.has(leaf.countryCode)) builtByCountry.set(leaf.countryCode, []);
    builtByCountry.get(leaf.countryCode).push(leaf);
  }

  const bySourceUrl = new Map();
  for (const leaf of builtLeaves) {
    const seen = new Set();
    for (const source of leaf.sources) {
      if (!source.url || seen.has(source.url)) continue;
      seen.add(source.url);
      if (!bySourceUrl.has(source.url)) bySourceUrl.set(source.url, []);
      bySourceUrl.get(source.url).push(leaf);
    }
  }
  for (const leaf of builtLeaves) {
    const shared = [];
    const seen = new Set();
    for (const source of leaf.sources) {
      if (!source.url || seen.has(source.url)) continue;
      seen.add(source.url);
      const targets = (bySourceUrl.get(source.url) ?? [])
        .filter((other) => other.id !== leaf.id)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((other) => ({ id: other.id, name: other.name, url: other.url }));
      if (targets.length > 0) shared.push({ url: source.url, targets });
    }
    leaf.sameSource = shared;
  }

  const countryCodes = [...builtByCountry.keys()].sort((a, b) => {
    const delta = countryName(a).localeCompare(countryName(b));
    return delta !== 0 ? delta : a.localeCompare(b);
  });

  const countryHubs = countryCodes.map((code) => {
    const cc = code.toLowerCase();
    const url = `/kb/attest/${cc}/`;
    const name = countryName(code);
    const countryRows = rowsByCountry.get(code) ?? [];
    const countryLeaves = builtByCountry.get(code) ?? [];
    const indexableLeaves = countryLeaves.filter((leaf) => leaf.indexable);

    const kindRows = KIND_ORDER.map((slug) => {
      const row = countryRows.find((entry) => KIND_SLUGS[entry.kind] === slug);
      if (!row) return null;
      const leaf = builtById.get(row.id);
      return {
        slug,
        id: row.id,
        name: row.name,
        kindLabel: KIND_NAMES[slug] ?? slug,
        verdict: row.verdict,
        gaps: row.gaps,
        enabled: enabledKindSet.has(slug),
        built: Boolean(leaf),
        indexable: Boolean(leaf?.indexable),
        url: leaf?.url,
        reasons: leaf?.reasons ?? [],
      };
    }).filter(Boolean);

    const heldBack = kindRows
      .filter((entry) => !entry.enabled)
      .map((entry) => ({
        ...entry,
        reason: "kind not enabled in this rollout batch",
      }));

    const overlapMap = new Map();
    for (const row of countryRows) {
      const slug = KIND_SLUGS[row.kind];
      for (const source of row.sources) {
        if (!overlapMap.has(source.host)) overlapMap.set(source.host, new Map());
        overlapMap.get(source.host).set(slug, {
          slug,
          kindLabel: KIND_NAMES[slug] ?? slug,
          name: row.name,
          verdict: row.verdict,
        });
      }
    }
    const overlap = [...overlapMap.entries()]
      .filter(([, kindsForHost]) => kindsForHost.size > 1)
      .map(([host, kindsForHost]) => ({
        host,
        kinds: [...kindsForHost.values()].sort(sortByKind),
      }))
      .sort((a, b) => a.host.localeCompare(b.host));

    const lastmod =
      countryRows
        .map((row) => manifest.ids[row.id]?.lastmod)
        .filter(Boolean)
        .sort()
        .at(-1) ?? latestManifest;

    const indexable = indexableLeaves.length > 0 && (heldBack.length > 0 || overlap.length > 0);
    return {
      type: "country",
      key: `attest/${cc}`,
      segments: ["attest", cc],
      url,
      countryCode: code,
      country: cc,
      countryName: name,
      name,
      title: `Attest identifiers for ${name}`,
      description: `${name}: Attest coverage for ${kindRows.length} identifier kinds, with verdicts, known gaps and cross-kind sources.`,
      kindRows,
      heldBack,
      overlap,
      leaves: countryLeaves,
      indexableLeaves,
      indexable,
      lastmod,
      commit: manifest.commit,
      repo: manifest.repo,
    };
  });

  const countryByCode = new Map(countryHubs.map((hub) => [hub.countryCode, hub]));

  for (const leaf of builtLeaves) {
    const hub = countryByCode.get(leaf.countryCode);
    const rowsForCountry = rowsByCountry.get(leaf.countryCode) ?? [];
    leaf.siblingKinds = KIND_ORDER.filter((slug) => slug !== leaf.kind)
      .map((slug) => {
        const row = rowsForCountry.find((entry) => KIND_SLUGS[entry.kind] === slug);
        if (!row) return null;
        return {
          slug,
          name: row.name,
          kindLabel: KIND_NAMES[slug] ?? slug,
          verdict: row.verdict,
          gaps: row.gaps,
          url: `${hub.url}#kind-${slug}`,
        };
      })
      .filter(Boolean);
    leaf.hubName = hub.name;
  }

  const allRows = rows;
  const verdictCounts = new Map();
  for (const row of allRows) verdictCounts.set(row.verdict, (verdictCounts.get(row.verdict) ?? 0) + 1);
  const verdictLegend = [...verdictCounts.entries()]
    .sort((a, b) => {
      const ai = VERDICT_ORDER.indexOf(a[0]);
      const bi = VERDICT_ORDER.indexOf(b[0]);
      return (ai < 0 ? VERDICT_ORDER.length : ai) - (bi < 0 ? VERDICT_ORDER.length : bi);
    })
    .map(([verdict, count]) => ({
      verdict,
      count,
      meaning: VERDICTS[verdict]?.meaning ?? "Coverage verdict recorded in Attest's coverage table.",
    }));

  const authorityMap = new Map();
  for (const row of allRows) {
    for (const source of row.sources) {
      if (!authorityMap.has(source.authority)) {
        authorityMap.set(source.authority, { authority: source.authority, hosts: new Set(), kinds: new Set(), ids: new Set() });
      }
      const entry = authorityMap.get(source.authority);
      entry.hosts.add(source.host);
      entry.kinds.add(SOURCE_KIND_LABEL[source.kind] ?? source.kind);
      entry.ids.add(row.id);
    }
  }
  const sources = [...authorityMap.values()]
    .map((entry) => ({
      authority: entry.authority,
      hosts: [...entry.hosts].sort(),
      kinds: [...entry.kinds].sort(),
      types: entry.ids.size,
    }))
    .sort((a, b) => b.types - a.types || a.authority.localeCompare(b.authority));

  const enabledLeaves = builtLeaves;
  const indexableLeaves = builtLeaves.filter((leaf) => leaf.indexable);
  const setIndexable = enabledLeaves.length > 0 && indexableLeaves.length > 0;
  const kindsSummary = kinds.map((kind) => {
    const all = enabledLeaves.filter((leaf) => leaf.kind === kind);
    return {
      kind,
      label: KIND_NAMES[kind] ?? kind,
      built: all.length,
      indexable: all.filter((leaf) => leaf.indexable).length,
    };
  });
  const setLastmod =
    enabledLeaves
      .map((leaf) => leaf.lastmod)
      .sort()
      .at(-1) ?? latestManifest;

  const setHub =
    kinds.length > 0
      ? {
          type: "set",
          key: "attest",
          segments: ["attest"],
          url: `/kb/${SET}/`,
          name: "Attest identifier reference",
          title: "Attest identifier reference",
          description:
            "Coverage, cited sources, known gaps and verdicts for Attest identifier validators, generated from the public repository at a pinned commit.",
          counts: {
            types: allRows.length,
            built: enabledLeaves.length,
            indexable: indexableLeaves.length,
            countries: countryHubs.length,
            indexableCountries: countryHubs.filter((hub) => hub.indexable).length,
            sources: sources.length,
          },
          kindsSummary,
          verdictLegend,
          sources,
          countries: countryHubs,
          leaves: enabledLeaves,
          indexableLeaves,
          indexable: setIndexable,
          lastmod: setLastmod,
          commit: manifest.commit,
          repo: manifest.repo,
        }
      : null;

  const rootIndexable = Boolean(setHub?.indexable);
  const rootLastmod = setLastmod || latestManifest;
  const root = {
    type: "root",
    key: "",
    segments: [],
    url: "/kb/",
    name: "Knowledge base",
    title: "Knowledge base",
    description:
      "Reference pages generated from public data, with sources, coverage verdicts and known gaps pinned to a source commit.",
    sets: setHub && setHub.indexable ? [setHub] : [],
    indexable: rootIndexable,
    lastmod: rootLastmod,
    commit: manifest.commit,
    repo: manifest.repo,
  };

  const pages = [
    root,
    ...(setHub ? [setHub] : []),
    ...countryHubs,
    ...builtLeaves,
  ];
  const byKey = new Map(pages.map((page) => [page.key, page]));
  const sitemap = pages
    .filter((page) => page.indexable)
    .map((page) => ({ url: page.url, lastModified: page.lastmod }));

  return {
    manifest: { repo: manifest.repo, commit: manifest.commit, lastmod: latestManifest },
    pages,
    root,
    setHub,
    countryHubs,
    leaves: builtLeaves,
    byKey,
    sitemap,
  };
}

let cached;

/** The KB page model, parsed once per build process. */
export function getKb() {
  if (!cached) cached = build();
  return cached;
}

/** Path segments for generateStaticParams; always includes the /kb/ root. */
export function kbStaticParams() {
  return getKb().pages.map((page) => ({ path: page.segments }));
}

/** Resolve a route's optional catch-all segments to one page record. */
export function findKbPage(segments) {
  const key = (segments ?? []).join("/");
  return getKb().byKey.get(key);
}

/** Indexable KB pages for app/sitemap.ts. */
export function kbSitemapEntries() {
  return getKb().sitemap;
}

export { SET as KB_SET, KIND_ORDER, KIND_NAMES };
