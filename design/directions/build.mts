/** node --import tsx design/directions/build.mts OUT_DIR : writes three static sites under OUT_DIR/{a,b,c}. */
import fs from "node:fs";
import path from "node:path";
import { esc, root } from "./shared/data";
import type { Live } from "./shared/parts";
import * as a from "./a/pages";
import * as b from "./b/pages";
import * as c from "./c/pages";

export type Page = { title: string; body: string; attrs?: string };
const out = process.argv[2];
if (!out) throw new Error("usage: build.mts OUT_DIR");
const live: Live = await fetch("https://hrabovskyi.online/status.json").then((r) => r.json());
const file = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
/* pages the prototype does not draw (feeds, privacy, old addresses) open on the live site */
const toLive = (s: string) => s.replace(/href="\/(?!(?:a|b|c|fonts|pics)\/)(?!play\.js)(?=[a-z])/g, 'href="https://hrabovskyi.online/');
const put = (p: string, s: string) => { const f = path.join(out, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, toLive(s)); };

fs.cpSync(path.join(root, "shared/pics"), path.join(out, "pics"), { recursive: true });
put("play.js", file("shared/play.js"));
for (const [id, site] of Object.entries({ a, b, c })) {
  put(`${id}/site.css`, [file("shared/type.css").replaceAll("FONT", site.font), file(`${id}/tokens.css`), file("shared/base.css"), file(`${id}/style.css`)].join("\n"));
  const pages: Record<string, Page> = site.pages(live);
  for (const [p, page] of Object.entries(pages))
    put(`${id}/${p}${p === "" || p.endsWith("/") ? "index.html" : ""}`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="light dark"><title>${esc(page.title)}</title><script>const t=new URLSearchParams(location.search).get("theme")||sessionStorage.theme;if(t){document.documentElement.dataset.theme=t;sessionStorage.theme=t}</script><link rel="stylesheet" href="/${id}/site.css"><script type="module" src="/play.js"></script></head><body ${page.attrs ?? ""}><a class="skip" href="#main">Skip to content</a>${page.body}</body></html>`);
  console.log(id, Object.keys(pages).length, "pages");
}
