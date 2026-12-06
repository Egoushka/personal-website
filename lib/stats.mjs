// The public aggregate `ws stats public` writes (counts of public things only; the owner's traffic never reaches it).
export const STATS_URL = "https://raw.githubusercontent.com/Egoushka/personal-website/stats-public/stats.json";

const num = (v) => Number.isInteger(v) && v >= 0;

export function validStats(d) {
  return !!d && typeof d.generated === "string" && [d.repos, d.stars, d.release_downloads, d.package_downloads].every(num) &&
    Array.isArray(d.packages) && d.packages.every((p) => typeof p.id === "string" && num(p.downloads)) &&
    Array.isArray(d.top_repos) && d.top_repos.every((r) => typeof r.name === "string" && num(r.stars));
}
