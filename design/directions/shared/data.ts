import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { PRODUCTS } from "../../../lib/shop";
import { projects, site, links } from "../../../lib/site";

export const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repo = path.join(root, "../..");

export type Thing = {
  slug: string; order: number; name: string; moment: string; state: "works" | "building" | "rests" | "didnt";
  line: string; clause: string; glyph: string; play?: string; pic?: string; picAlt?: string; picNote?: string;
  getLabel?: string; getHref?: string; codeHref?: string; note?: string; result?: string; html: string;
};
export type Note = { slug: string; title: string; date: string; description: string; project?: string; html: string };

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const md = (s: string) => String(unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSlug).use(rehypeStringify).processSync(s)).replace(/<th><\/th>/g, "<td></td>");
const read = (dir: string) => fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => ({ slug: f.slice(0, -3), ...matter(fs.readFileSync(path.join(dir, f), "utf8")) }));

export const things: Thing[] = read(path.join(root, "content/things"))
  .map(({ slug, data, content }) => ({ slug, ...data, html: md(content) }) as unknown as Thing).sort((a, b) => a.order - b.order);
export const notes: Note[] = read(path.join(repo, "content/posts"))
  .map(({ slug, data, content }) => ({ slug, ...data, html: md(content.replace(/```(diagram|figure|chart)[\s\S]*?```/g, "")) }) as unknown as Note)
  .sort((a, b) => b.date.localeCompare(a.date));
export const me = JSON.parse(fs.readFileSync(path.join(root, "content/me.json"), "utf8"));
export const smaller = projects.filter((p) => !things.some((t) => t.slug === p.slug));
export const products = PRODUCTS;
export { site, links };
export const STATE = { works: "Works, I use it", building: "Still building", rests: "Resting", didnt: "Didn’t work" } as const;
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const monthYear = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
