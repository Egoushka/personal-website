import type { Metadata } from "next";
import WaitlistPage from "@/components/WaitlistPage";
import { pageMetadata } from "@/lib/metadata";
import { waitlistProduct } from "@/lib/waitlist";

const product = waitlistProduct("oura");

/** Demand test: reachable by link, not in the nav, the sitemap or search (same rule as /mira/). */
export const metadata: Metadata = {
  ...pageMetadata({ title: "Oura data you own, waitlist", description: product.lede, path: "/oura/" }),
  robots: { index: false, follow: false },
};

// Invented series, 30 points, for the mock only.
const HRV = [52, 55, 49, 58, 61, 57, 54, 60, 63, 59, 56, 62, 65, 61, 58, 64, 67, 63, 60, 66, 69, 64, 61, 67, 70, 66, 62, 68, 71, 67];
const W = 300, H = 80;
const min = Math.min(...HRV), max = Math.max(...HRV);
const points = HRV.map((v, i) => `${((i / (HRV.length - 1)) * W).toFixed(1)},${(H - ((v - min) / (max - min)) * (H - 8) - 4).toFixed(1)}`).join(" ");

export default function Page() {
  return (
    <WaitlistPage
      product={product}
      what={[
        "The Oura app keeps its own view of your history. This pulls your ring data into a database that you own, so you can keep it, query it, and chart trends over months, next to things Oura never sees such as your calendar load.",
        "Ask an AI assistant for a trend and get a chart back in the chat.",
      ]}
      who="Oura Ring owners who want their history and longer trends outside the app, and people who already run their own servers."
      status="The self-hosted version works today: I run it for myself, and the code is open source. It needs you to register your own Oura app and run a few containers, so if enough people want it, I may build a version that does not."
      links={[
        { href: "https://github.com/Egoushka/oura-platform", label: "The warehouse on GitHub (Apache-2.0)" },
        { href: "https://github.com/Egoushka/oura-mcp-app", label: "The trend chart for AI assistants on GitHub (Apache-2.0)" },
      ]}
      note="This is an independent project. It is not made by, affiliated with or endorsed by Oura."
      mock={
        <figure className="space-y-2">
          <figcaption className="flex justify-between"><span className="font-medium">Average HRV, 30 days</span><span className="text-muted-foreground">7 / 30 / 90</span></figcaption>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A line chart with a rising trend, invented data" className="w-full text-brand">
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        </figure>
      }
      mockCaption="A mock with invented numbers, in the shape of the trend chart. It is not a screenshot and no real health data is shown."
    />
  );
}
