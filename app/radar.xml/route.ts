import { getRadar } from "@/lib/radar";
import { buildRadarAtom } from "@/lib/radar-feed";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildRadarAtom(getRadar()), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
}
