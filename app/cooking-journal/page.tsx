import type { Metadata } from "next";
import WaitlistPage from "@/components/WaitlistPage";
import { pageMetadata } from "@/lib/metadata";
import { waitlistProduct } from "@/lib/waitlist";

const product = waitlistProduct("cooking-journal");

/** Demand test: reachable by link, not in the nav, the sitemap or search (same rule as /mira/). */
export const metadata: Metadata = {
  ...pageMetadata({ title: "Cooking journal waitlist", description: product.lede, path: "/cooking-journal/" }),
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <WaitlistPage
      product={product}
      what={[
        "Recipe managers save other people's recipes. This is a place for your own notes: the variation that worked, the oven setting that is right for your oven, the technique you keep forgetting.",
        "Find an entry again by the words you remember or by what it was about. It converts a temperature to your oven dial and says so when a setting has not been measured. An AI assistant can read and write the journal too.",
      ]}
      who="Home cooks who keep changing a recipe and lose what they learned."
      status="It works today: I use it myself, and it is open source. If enough people want it, I may build a version that needs no server of your own."
      links={[{ href: "https://github.com/Egoushka/recipes", label: "The code on GitHub (MIT)" }]}
      mock={
        <div className="space-y-3">
          <p className="font-medium">Oven dial</p>
          <table className="w-full text-left">
            <thead className="text-muted-foreground">
              <tr><th className="py-1 pr-4 font-normal">Mark</th><th className="py-1 pr-4 font-normal">Degrees C</th><th className="py-1 font-normal">Note</th></tr>
            </thead>
            <tbody>
              <tr><td className="py-1 pr-4">4</td><td className="py-1 pr-4">180</td><td className="py-1 text-muted-foreground">generic scale, not measured on my oven</td></tr>
              <tr><td className="py-1 pr-4">5</td><td className="py-1 pr-4">190</td><td className="py-1 text-muted-foreground">generic scale, not measured on my oven</td></tr>
            </tbody>
          </table>
          <p className="text-muted-foreground">Search: &ldquo;the loaf that came out too dense&rdquo; finds the entry by meaning, not only by words.</p>
        </div>
      }
      mockCaption="A mock with invented entries, drawn from the README. It is not a screenshot: the real service has no web page of its own yet."
    />
  );
}
