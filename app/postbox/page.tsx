import type { Metadata } from "next";
import WaitlistPage from "@/components/WaitlistPage";
import { pageMetadata } from "@/lib/metadata";
import { waitlistProduct } from "@/lib/waitlist";

const product = waitlistProduct("postbox");

/** Demand test: reachable by link, not in the nav, the sitemap or search (same rule as /mira/). */
export const metadata: Metadata = {
  ...pageMetadata({ title: "Postbox waitlist", description: product.lede, path: "/postbox/" }),
  robots: { index: false, follow: false },
};

const rows: { tier: string; text: string; state: string }[] = [
  { tier: "full", text: "Invoice from a known supplier", state: "agent reads the message" },
  { tier: "metadata", text: "Newsletter from a new sender", state: "agent sees sender and subject only" },
  { tier: "excluded", text: "Work account", state: "agent sees nothing" },
];

export default function Page() {
  return (
    <WaitlistPage
      product={product}
      what={[
        "You give an AI agent access to your mail. Postbox sits between them. The agent reads mail filtered by how far you trust the sender, and it can only propose an outgoing message.",
        "Nothing is sent until a human decision arrives that the code can verify and an agent cannot produce.",
      ]}
      who="Developers and small teams who want an agent to help with mail without handing it the power to send as them."
      status="Milestone 1 is in progress. It is private and the name is a working name, so there is nothing to download yet. The waitlist tells me whether to carry on."
      mock={
        <div className="space-y-4">
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.text} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="w-20 font-mono text-xs text-muted-foreground">{r.tier}</span>
                <span>{r.text}</span>
                <span className="text-muted-foreground">{r.state}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-md border p-3">
            <p className="font-medium">Proposed send, waiting for you</p>
            <p className="mt-1 text-muted-foreground">To: a supplier. Subject: Re: invoice 118. Draft by the agent.</p>
            <p className="mt-2 font-mono text-xs text-muted-foreground">Nothing is sent until you decide.</p>
          </div>
        </div>
      }
      mockCaption="A mock with invented mail, drawn from the design. It is not a screenshot: there is no interface yet."
    />
  );
}
