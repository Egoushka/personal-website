import { getRadar } from "@/lib/radar";
import { buildRadarJson } from "@/lib/radar-feed";

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(buildRadarJson(getRadar()), null, 2), {
    headers: { "Content-Type": "application/feed+json; charset=utf-8" },
  });
}
