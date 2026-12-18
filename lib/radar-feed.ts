import { Feed } from "feed";
import { site } from "./site";
import type { RadarEntry } from "./radar";

export function entrySlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function entryUrl(e: RadarEntry): string {
  return `${site.url}/radar/#${entrySlug(e.name)}`;
}

function entryText(e: RadarEntry): string {
  const parts = [`${e.ring} · ${e.quadrant} · since ${e.since}`, e.reason];
  if (e.result) parts.push(`Result: ${e.result}`);
  for (const a of e.affects ?? []) parts.push(`Affects ${a.ecosystem} ${a.name} ${a.affected}; fixed in ${a.fixed}: ${a.fix}`);
  return parts.join("\n");
}

export function buildRadarJson(entries: RadarEntry[]) {
  return {
    version: "https://jsonfeed.org/version/1.1",
    title: `${site.name} — Tech radar`,
    home_page_url: `${site.url}/radar/`,
    feed_url: `${site.url}/radar.json`,
    description: "What I adopt, trial, assess or hold; machine-readable affects ranges are included per entry.",
    items: entries.map((e) => ({
      id: entryUrl(e),
      url: entryUrl(e),
      title: `${e.name} (${e.ring})`,
      content_text: entryText(e),
      date_published: `${e.since}T00:00:00Z`,
      tags: [e.ring, e.quadrant, ...(e.affects?.map((a) => a.name) ?? [])],
      _radar: {
        name: e.name,
        quadrant: e.quadrant,
        ring: e.ring,
        since: e.since,
        affects: e.affects ?? [],
      },
    })),
  };
}

export function buildRadarAtom(entries: RadarEntry[]): string {
  const feed = new Feed({
    title: `${site.name} — Tech radar`,
    description: "What I adopt, trial, assess or hold, with machine-readable affects ranges.",
    id: `${site.url}/radar/`,
    link: `${site.url}/radar/`,
    language: "en",
    updated: entries[0] ? new Date(`${entries[0].since}T00:00:00Z`) : undefined,
    feedLinks: {
      json: `${site.url}/radar.json`,
      atom: `${site.url}/radar.xml`,
    },
    author: { name: site.name, email: site.email, link: site.url },
  });
  for (const e of entries) {
    const url = entryUrl(e);
    const when = new Date(`${e.since}T00:00:00Z`);
    feed.addItem({
      title: `${e.name} (${e.ring})`,
      id: url,
      link: url,
      description: e.reason,
      content: entryText(e),
      published: when,
      date: when,
      category: [{ name: e.quadrant }, ...(e.affects?.map((a) => ({ name: a.name })) ?? [])],
    });
  }
  return feed.atom1();
}
