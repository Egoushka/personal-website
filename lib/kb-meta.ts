import type { Metadata } from "next";
import { pageMetadata } from "./metadata";

/** Metadata for one KB page, noindex when the thin-page rule excludes it. */
export function kbMetadata(page: {
  title: string;
  description: string;
  url: string;
  indexable: boolean;
}): Metadata {
  const base = pageMetadata({
    title: page.title,
    description: page.description,
    path: page.url,
  });
  return page.indexable ? base : { ...base, robots: { index: false, follow: true } };
}
