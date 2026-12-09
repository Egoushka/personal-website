// Layer one of the private-terms guard (spec: "Public data only, and the private-terms
// guard"). Committed, because `.private-terms` is gitignored and CI does not have it.
// Classes by shape, not by entropy: a test vector or a hash is long and random but is not
// a key. Layer two is `.private-terms`, one extended regex per line, when it exists.
import fs from "node:fs";

/** Octets and prefixes of the three documentation ranges (RFC 5737). */
const DOC_RANGES = ["192.0.2.", "198.51.100.", "203.0.113."]; // derive: RFC 5737 TEST-NET-1, -2, -3

const ipv4 = /(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?![\w]|\.\d)/g;
const octetsOk = (ip) => ip.split(".").every((o) => Number(o) <= 255 && String(Number(o)) === o); // derive: an IPv4 octet is a byte
/** A four-part number written as a version: `v1.2.3.4`, `version 1.2.3.4`, `net 8.0.0.0`, `pkg@1.2.3.4`, `1.2.3.4-rc1`. */
const versioned = (line, at, ip) => /(?:\bv|version\s|@|\bnet\s|==|>=|~)\s?$/i.test(line.slice(0, at)) || /^-[A-Za-z]/.test(line.slice(at + ip.length));

/** Class name -> finder returning the matched strings of one line. */
export const CLASSES = {
  "home-path-linux": (line) => line.match(/\/home\/[A-Za-z0-9._-]+\//g) ?? [],
  "home-path-macos": (line) => line.match(/\/Users\/[A-Za-z0-9._-]+\//g) ?? [],
  "home-path-windows": (line) => line.match(/\b[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s"']+/g) ?? [],
  "work-segment": (line) => line.match(/(?<![A-Za-z0-9_-])work\/[A-Za-z0-9._-]+/g) ?? [],
  ipv4: (line) =>
    [...line.matchAll(ipv4)]
      .filter((m) => octetsOk(m[0]) && !DOC_RANGES.some((p) => m[0].startsWith(p)) && !versioned(line, m.index, m[0]))
      .map((m) => m[0]),
  key: (line) =>
    line.match(
      /\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|xox[abprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/g, // derive: the documented length of each provider's key format
    ) ?? [],
  "private-key": (line) => (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(line) ? ["-----BEGIN PRIVATE KEY-----"] : []),
};

/** Layer two: the regexes of a `.private-terms` file, [] when absent. */
export function readPrivateTerms(file) {
  if (!file || !fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => new RegExp(l, "i"));
}

/** Every hit in a text: [{ class, match, line }] (line is 1-based). */
export function scanText(text, terms = []) {
  const hits = [];
  text.split("\n").forEach((line, i) => {
    for (const [name, find] of Object.entries(CLASSES)) for (const match of find(line)) hits.push({ class: name, match, line: i + 1 });
    for (const re of terms) {
      const m = re.exec(line);
      if (m) hits.push({ class: "private-terms", match: m[0], line: i + 1 });
    }
  });
  return hits;
}
