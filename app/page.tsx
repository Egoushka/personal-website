import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import { PersonAndSiteLd } from "@/components/JsonLd";
import Bench from "@/components/bench/Bench";
import ProductList from "@/components/ProductList";
import SubscribeForm from "@/components/SubscribeForm";
import { Users, Plug, Megaphone, MessageSquare } from "@/components/ui/icons";
import { site, projects } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";
import { getTopicUsage } from "@/lib/readings";
import { topicName } from "@/lib/topics";
import { getLive } from "@/lib/live";
import { CHANNELS } from "@/lib/shop";

const ICON = { users: Users, plug: Plug, megaphone: Megaphone, message: MessageSquare };

export const metadata: Metadata = pageMetadata({
  title: { absolute: `${site.name} — ${site.role}` },
  description: site.description,
  path: "/",
});

/**
 * The home page.
 *
 * One job: a stranger picks up a thing and sees what it asks, what answers it
 * and what is still open, one click from its dossier. A figure here belongs to a
 * thing or a product; counts about the work itself live on /stats/.
 */
export default function Home() {
  /*
    Every topic anything references, not just the ones posts use: a topic page
    nothing links to is orphaned.
  */
  const topics = getTopicUsage();

  return (
    <Shell current="home">
      <PersonAndSiteLd />

      <header className="hero hero-bench">
        <div>
          <h1>{site.intro}</h1>
        </div>
        <div>
          <p className="lede">
            I build small tools for .NET teams and for people who run AI agents. There are {projects.length} things on
            this bench: pick one up for what it asks, what the numbers say and what I still do not know.
          </p>
          <div className="acts">
            <Link className="key key-lg" href="/shop/">
              See the products
            </Link>
            <Link className="key key-lg" href="/partner/">
              Build one with me
            </Link>
          </div>
        </div>
      </header>

      <Bench />

      <div className="mc-grid mt-16">
        <section className="pn wide" style={{ "--c": 12 } as React.CSSProperties} aria-labelledby="prod-h">
          <div className="pn-head">
            <h2 id="prod-h">Products</h2>
            <Link className="key key-ghost key-sm" href="/shop/">
              Shop
            </Link>
          </div>
          <ProductList live={getLive()} />
          <div className="pn-foot">
            <span>free part listed before the paid part</span>
          </div>
        </section>

        <section className="pn" style={{ "--c": 6 } as React.CSSProperties} aria-labelledby="open-h">
          <div className="pn-head">
            <h2 id="open-h">Open to partners</h2>
            <span className="chip chip-good">{CHANNELS.length} open</span>
          </div>
          <ul className="chan">
            {CHANNELS.map((c) => {
              const Icon = ICON[c.icon];
              return (
                <li key={c.id}>
                  <Icon aria-hidden="true" />
                  <b>{c.name}</b>
                  <p>{c.text}</p>
                </li>
              );
            })}
          </ul>
          <Link className="key" href="/partner/">
            How partnering works
          </Link>
        </section>

        {topics.length > 0 && (
          <section className="pn" style={{ "--c": 6 } as React.CSSProperties} aria-labelledby="home-topics">
            <div className="pn-head">
              <h2 id="home-topics">Browse by topic</h2>
            </div>
            <ul className="flex flex-wrap gap-2">
              {topics.map((t) => (
                <li key={t.slug}>
                  <Link
                    prefetch={false}
                    href={`/topics/${t.slug}/`}
                    className="inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm transition-colors hover:border-input hover:bg-accent"
                  >
                    {topicName(t.slug)}
                    {/* A count of 1 is not a count, it is a label repeating itself. */}
                    {t.total > 1 && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {t.total}
                        <span className="visually-hidden"> items</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <SubscribeForm from="home" />
    </Shell>
  );
}
