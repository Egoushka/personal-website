// The public aggregate `ws stats public` writes (counts of public things only; the owner's traffic never reaches it).
export const STATS_URL = "https://raw.githubusercontent.com/Egoushka/personal-website/stats-public/stats.json";

const num = (v) => Number.isInteger(v) && v >= 0;

const repoOk = (r) =>
  !!r && typeof r.name === "string" && [r.stars, r.release_downloads].every(num) &&
  (r.no_data !== undefined ? typeof r.no_data === "string" : [r.views, r.visitors, r.clones, r.cloners].every(num)) &&
  Array.isArray(r.packages) && r.packages.every((p) => typeof p.id === "string" && num(p.downloads));

/** The per-repo fields are optional: a file from before they existed still draws the old panel. */
export function validStats(d) {
  return !!d && typeof d.generated === "string" && [d.repos, d.stars, d.release_downloads, d.package_downloads].every(num) &&
    Array.isArray(d.packages) && d.packages.every((p) => typeof p.id === "string" && num(p.downloads)) &&
    Array.isArray(d.top_repos) && d.top_repos.every((r) => typeof r.name === "string" && num(r.stars)) &&
    (d.all_repos === undefined || (Array.isArray(d.all_repos) && d.all_repos.every(repoOk) && [d.views, d.visitors, d.clones].every(num)));
}
