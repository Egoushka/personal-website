import { site, isPrelive } from "@/lib/site";

export const dynamic = "force-static";

// A route handler, not `app/robots.ts`: Next's Robots type cannot emit the
// `Content-Signal` line, which is how a site states what AI crawlers may do with
// its pages (contentsignals.org). Everything is allowed: the docs exist to be read
// by people and by the agents working for them.
export function GET(): Response {
  // Prelive is a tailnet address that nothing can crawl, so this is insurance
  // rather than a control: it keeps a staging copy out of results if it is ever
  // reachable from somewhere else.
  const body = isPrelive
    ? "User-agent: *\nDisallow: /\n"
    : [
        "User-agent: *",
        "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
        "Allow: /",
        "",
        `Sitemap: ${site.url}/sitemap.xml`,
        "",
      ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
