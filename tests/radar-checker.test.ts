import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkAgainstSchema, loadRadarSchema } from "../lib/radar-schema.mjs";
import { getRadar, parseRadar, type RadarEntry } from "../lib/radar";
import { checkManifest, checkStack, parseManifest, satisfies } from "../lib/radar-check";
import { buildRadarAtom, buildRadarJson } from "../lib/radar-feed";
import RadarPage from "../app/radar/page";
import RadarChecker from "../components/RadarChecker";
import { findElement, mountChecker, recordNetwork } from "./radar-checker-mount";

const NUGET_AFFECT = {
  ecosystem: "nuget" as const,
  name: "Some.Package",
  affected: ">=1.0.0 <1.4.0",
  fixed: "1.4.0",
  fix: "Upgrade Some.Package to 1.4.0.",
};

const NPM_AFFECT = {
  ecosystem: "npm" as const,
  name: "left-pad",
  affected: ">=1.0.0 <1.2.0",
  fixed: "1.2.0",
  fix: "Upgrade left-pad to 1.2.0.",
};

const AFFECT_ENTRY: RadarEntry = {
  name: "Fixture fix",
  quadrant: "data",
  ring: "adopt",
  since: "2026-11-19",
  reason: "A fixture entry for the checker tests.",
  repoKind: "personal",
  affects: [NUGET_AFFECT, NPM_AFFECT],
};

const CSPROJ = `<Project Sdk="Microsoft.NET.Sdk">
  <ItemGroup>
    <PackageReference Include="Some.Package" Version="1.2.3" />
    <PackageReference Include="Other.Package" Version="9.9.9" />
  </ItemGroup>
</Project>`;

const PACKAGE_JSON = JSON.stringify({
  name: "fixture",
  dependencies: { "left-pad": "^1.1.0", "other-pkg": "3.0.0" },
});

const PACKAGE_LOCK = JSON.stringify({
  name: "fixture",
  lockfileVersion: 3,
  packages: {
    "": { dependencies: { "left-pad": "^1.1.0" } },
    "node_modules/left-pad": { version: "1.1.4" },
    "node_modules/@scope/pkg": { version: "2.0.0" },
  },
});

const COMPOSE = `services:
  db:
    image: postgres:18.6
    environment:
      POSTGRES_PASSWORD: example
  other:
    image: postgres:18.7
`;

test("affects schema accepts a valid range and rejects malformed entries", () => {
  const schema = loadRadarSchema();
  assert.deepEqual(checkAgainstSchema({ entries: [AFFECT_ENTRY] }, schema), []);
  const bad = [
    { ...NUGET_AFFECT, ecosystem: "pip" },
    { ...NUGET_AFFECT, affected: "not a range!" },
    { ...NUGET_AFFECT, fixed: "" },
    { ...NUGET_AFFECT, fix: undefined },
    { ...NUGET_AFFECT, extra: true },
  ];
  for (const affect of bad) {
    assert.notDeepEqual(
      checkAgainstSchema({ entries: [{ ...AFFECT_ENTRY, affects: [JSON.parse(JSON.stringify(affect))] }] }, schema),
      [],
    );
  }
  assert.notDeepEqual(checkAgainstSchema({ entries: [{ ...AFFECT_ENTRY, affects: "1.2.3" }] }, schema), []);
  assert.throws(() => parseRadar({ entries: [{ ...AFFECT_ENTRY, affects: bad }] }), /affects/);
});

test("satisfies matches comparator ranges and not versions past the fix", () => {
  assert.equal(satisfies("1.2.3", ">=1.0.0 <1.4.0"), true);
  assert.equal(satisfies("1.4.0", ">=1.0.0 <1.4.0"), false);
  assert.equal(satisfies("0.9.9", ">=1.0.0 <1.4.0"), false);
  assert.equal(satisfies("18.6", ">=18.0.0 <18.7.0"), true);
  assert.equal(satisfies("18.7.0", ">=18.0.0 <18.7.0"), false);
  assert.equal(satisfies("1.0.0", ">=2.0.0 || <1.0.1"), true);
});

test("a pasted csproj finds the affected NuGet package", () => {
  const parsed = parseManifest(CSPROJ, "Fixture.csproj");
  assert.equal(parsed.kind, "nuget");
  assert.deepEqual(parsed.packages, [
    { ecosystem: "nuget", name: "Some.Package", version: "1.2.3" },
    { ecosystem: "nuget", name: "Other.Package", version: "9.9.9" },
  ]);
  const hits = checkManifest(CSPROJ, "Fixture.csproj", [AFFECT_ENTRY]).hits;
  assert.equal(hits.length, 1);
  assert.equal(hits[0].entry.name, "Fixture fix");
  assert.equal(hits[0].affect.fix, "Upgrade Some.Package to 1.4.0.");
  assert.equal(hits[0].installed.name, "Some.Package");
});

test("a pasted package.json matches npm dependencies", () => {
  const parsed = parseManifest(PACKAGE_JSON, "package.json");
  assert.equal(parsed.kind, "npm");
  assert.deepEqual(parsed.packages.map((p) => `${p.name}@${p.version}`), ["left-pad@1.1.0", "other-pkg@3.0.0"]);
  const hits = checkManifest(PACKAGE_JSON, "package.json", [AFFECT_ENTRY]).hits;
  assert.equal(hits.length, 1);
  assert.equal(hits[0].affect.ecosystem, "npm");
  assert.equal(hits[0].installed.version, "1.1.0");
});

test("a pasted package-lock.json reads exact installed versions", () => {
  const parsed = parseManifest(PACKAGE_LOCK, "package-lock.json");
  assert.equal(parsed.kind, "npm");
  assert.ok(parsed.packages.some((p) => p.name === "left-pad" && p.version === "1.1.4"));
  assert.ok(parsed.packages.some((p) => p.name === "@scope/pkg" && p.version === "2.0.0"));
  const hits = checkManifest(PACKAGE_LOCK, "package-lock.json", [AFFECT_ENTRY]).hits;
  assert.equal(hits.length, 1);
  assert.equal(hits[0].installed.version, "1.1.4");
});

test("a pasted compose.yaml matches the radar's Postgres image range", () => {
  const entries = getRadar();
  const parsed = parseManifest(COMPOSE, "compose.yaml");
  assert.equal(parsed.kind, "compose");
  assert.deepEqual(parsed.packages.map((p) => `${p.ecosystem}:${p.name}@${p.version}`), ["docker:postgres@18.6", "docker:postgres@18.7"]);
  const hits = checkManifest(COMPOSE, "compose.yaml", entries).hits;
  assert.equal(hits.length, 1);
  assert.equal(hits[0].entry.name, "Postgres 18.7 patch");
  assert.equal(hits[0].installed.version, "18.6");
  assert.equal(hits[0].affect.fixed, "18.7.0");
});

test("checkStack dedupes a package that matches the same entry twice", () => {
  const hits = checkStack(
    [
      { ecosystem: "nuget", name: "some.package", version: "1.2.3" },
      { ecosystem: "nuget", name: "SOME.PACKAGE", version: "1.2.3" },
    ],
    [AFFECT_ENTRY],
  );
  assert.equal(hits.length, 1);
});

test("the radar feed carries every entry, its range and its fix", () => {
  const entries = getRadar();
  const json = buildRadarJson(entries);
  assert.equal(json.items.length, entries.length);
  const pg = json.items.find((i) => i._radar.name === "Postgres 18.7 patch");
  assert.ok(pg);
  assert.equal(pg._radar.affects[0].ecosystem, "docker");
  assert.equal(pg._radar.affects[0].fixed, "18.7.0");
  const atom = buildRadarAtom(entries);
  assert.match(atom, /<feed\b/);
  assert.match(atom, /Postgres 18\.7 patch/);
  assert.match(atom, /fixed in 18\.7\.0/);
});

test("the radar checker makes no network call and the CSP stays self-only", async () => {
  const onPage = findElement(RadarPage(), (e) => e.type === RadarChecker);
  assert.deepEqual(onPage?.props.entries, getRadar(), "the radar page gives the checker every entry");

  // Every way in (paste, file, clear) on the real component, with every way out replaced by a recorder.
  const { calls, tracked, restore } = recordNetwork();
  try {
    const checker = await mountChecker();
    const secret = "Internal.Secret.Feed";
    const manifest = PACKAGE_LOCK.replace("{", `{"name": "${secret}",`);
    let tree = checker.render({ entries: [AFFECT_ENTRY] });
    findElement(tree, (e) => e.type === "textarea")!.props.onChange({ target: { value: manifest } });
    tree = checker.render({ entries: [AFFECT_ENTRY] });
    assert.ok(findElement(tree, (e) => e.type === "li"), "the pasted manifest was matched");
    findElement(tree, (e) => e.type === "button")!.props.onClick();
    tree = checker.render({ entries: [AFFECT_ENTRY] });
    assert.equal(findElement(tree, (e) => e.type === "li"), undefined, "Clear empties the result");
    const file = { name: "package-lock.json", text: async () => manifest };
    findElement(tree, (e) => e.type === "input")!.props.onChange({ target: { files: [file] } });
    await new Promise((done) => setImmediate(done));
    tree = checker.render({ entries: [AFFECT_ENTRY] });
    assert.ok(findElement(tree, (e) => e.type === "li"), "the chosen file was matched");
  } finally {
    restore();
  }
  assert.deepEqual(calls, [], "the checker made a network call");
  assert.deepEqual(tracked, [["radar-check", { kind: "npm", packages: 2, hits: 1 }]], "only counts are reported");
  const caddy = fs.readFileSync("deploy/Caddyfile", "utf8");
  const notpack = caddy.match(/header @notpack Content-Security-Policy "([^"]+)"/)?.[1] ?? "";
  assert.match(notpack, /connect-src 'self'/);
  assert.ok(!/connect-src[^;]*https?:/.test(notpack));
  for (const route of ["app/radar.json/route.ts", "app/radar.xml/route.ts"]) {
    assert.ok(fs.existsSync(route), `${route} exists`);
  }
  assert.match(caddy, /@feeds[\s\S]*?\/radar\.json/);
  assert.match(caddy, /@feeds[\s\S]*?\/radar\.xml/);
});
