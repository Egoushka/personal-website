import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findKbPage, kbStaticParams } from "@/lib/kb/pages.mjs";
import { kbMetadata } from "@/lib/kb-meta";
import { KbCountryView, KbLeafView, KbRootView, KbSetView } from "@/components/KbViews";

type Params = { path?: string[] };
type KbPage = {
  type: "root" | "set" | "country" | "leaf";
  title: string;
  description: string;
  url: string;
  indexable: boolean;
};

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return kbStaticParams().map(({ path }: { path: string[] }) => ({ path }));
}

function pageFor(segments: string[] | undefined): KbPage {
  const page = findKbPage(segments ?? []);
  if (!page) notFound();
  return page as KbPage;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { path } = await params;
  return kbMetadata(pageFor(path));
}

export default async function KbPage({ params }: { params: Promise<Params> }) {
  const { path } = await params;
  const page = pageFor(path);
  if (page.type === "root") return <KbRootView page={page} />;
  if (page.type === "set") return <KbSetView page={page} />;
  if (page.type === "country") return <KbCountryView page={page} />;
  return <KbLeafView page={page} />;
}
