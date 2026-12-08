import { buildChangelogFeed } from "@/lib/changelog-feed";
import { getChangelog } from "@/lib/changelog";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildChangelogFeed(getChangelog()).atom1(), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
}
