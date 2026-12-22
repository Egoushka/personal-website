import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/Shell";
import { PersonAndSiteLd } from "@/components/JsonLd";
import NextStep from "@/components/NextStep";
import ShippedFeed from "@/components/ShippedFeed";
import ProductList from "@/components/ProductList";
import SelectedWork from "@/components/SelectedWork";
import ProjectThreads from "@/components/ProjectThreads";
import { ArrowRight, Users, Plug, Megaphone, MessageSquare } from "@/components/ui/icons";
import { site } from "@/lib/site";
import { pickNext } from "@/lib/next-step";
import { pageMetadata } from "@/lib/metadata";
import { formatDate, getAllPosts } from "@/lib/posts";
import SubscribeForm from "@/components/SubscribeForm";
import { getReadings, getTopicUsage } from "@/lib/readings";
import { topicName } from "@/lib/topics";
import { getLive, getShipped } from "@/lib/live";
import { CHANNELS, PRODUCTS } from "@/lib/shop";

const ICON = { users: Users, plug: Plug, megaphone: Megaphone, message: MessageSquare };

/* Where a visitor goes next, by what they came for. Each one is a page that exists. */
const START = [
  { href: "/projects/", label: "What I build", text: "Every project in three threads, what it does and where it stands" },
  { href: "/shop/", label: "Free to use", text: "The tools, free part listed before the paid part" },
  { href: "/writing/", label: "Read", text: "Posts on .NET, agents and what broke while building" },
  { href: "/about/#contact", label: "Reach me", text: "Work with me, partner, or ask a question" },
];

export const metadata: Metadata = pageMetadata({
  title: { absolute: `${site.name} — ${site.role}` },
  description: site.description,
  path: "/",
});

/**
 * The home page.
 *
 * One job: a stranger who has never heard of me should know what is here for
 * them (tools to use, writing to read, a way to reach me) and be one click
 * from it. Nothing on this page reports on me; counts about the work live on
 * /stats/, where each one says what it does and does not mean.
 */
export default function Home() {
  const r = getReadings();
  const posts = getAllPosts();
  const newest = posts[0];
  const start = { read: newest, tryIt: newest ? pickNext(newest, posts, undefined).tryIt : undefined };
  /*
    Every topic anything references, not just the ones posts use: a topic page
    nothing links to is orphaned.
  */
  const topics = getTopicUsage();
  const shipped = getShipped();
  const live = getLive();

  return (
    <Shell current="home">
      <PersonAndSiteLd />

      <header className="hero">
        <div>
          <h1>{site.intro}</h1>
          <p className="lede">
            Small tools for .NET backends and for the AI agents that call them, personal data kept on a box I run, and
            notes on what broke while building them. The essentials of every tool are free; where a paid part exists,
            it is listed, and none has a price yet.
          </p>
          <div className="acts">
            <Link className="key key-primary key-lg" href="/shop/">
              See the products <ArrowRight />
            </Link>
            <Link className="key key-lg" href="/partner/">
              Build one with me
            </Link>
            <Link className="key key-ghost key-lg" href="/writing/">
              Read the writing
            </Link>
          </div>
        </div>
        <nav className="pn" aria-labelledby="start-h">
          <div className="pn-head">
            <h2 id="start-h">What is here for you</h2>
          </div>
          <ul className="posts">
            {START.map((x) => (
              <li key={x.href}>
                <Link prefetch={false} href={x.href}>
                  <span className="meta">{x.label}</span>
                  <b>{x.text}</b>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* One thing to read and one to try, from the newest post. A click is the home-read or home-try event. */}
      <div className="-mt-4 mb-10">
        <NextStep step={start} from="home" event="home" heading="Start here" />
      </div>

      <section className="mb-16" aria-labelledby="selected-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="selected-h" className="font-display text-3xl font-semibold tracking-tight">
              Worth opening first
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Six projects from the three threads below, each with the interesting part stated plainly. Every project
              has its own page with what it does, what has been measured, and what has not been built yet.
            </p>
          </div>
          <Link className="key key-ghost key-sm" href="/projects/">
            All {r.projects} projects
          </Link>
        </div>
        <SelectedWork className="mt-6" />
      </section>

      <section className="mb-16" aria-labelledby="threads-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="threads-h" className="font-display text-3xl font-semibold tracking-tight">
              Three threads through the work
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              The projects are not one list of unrelated things. Each one sits in a thread; open a thread in the
              project index to narrow the list to it.
            </p>
          </div>
          <Link className="key key-ghost key-sm" href="/projects/">
            Filter the index
          </Link>
        </div>
        <ProjectThreads className="mt-6" />
      </section>

      <section className="pn mb-4" style={{ "--c": 12 } as React.CSSProperties} aria-labelledby="shipped-h">
        <div className="pn-head">
          <h2 id="shipped-h">Recently shipped</h2>
          <Link className="key key-ghost key-sm" href="/shipped/">
            All shipped
          </Link>
        </div>
        <div className="pn-body">
          {shipped.length > 0 ? (
            <ShippedFeed items={shipped.slice(0, 5)} />
          ) : (
            <p className="text-sm text-muted-foreground">
              No source answered when this page was built. The work is on{" "}
              <a href={site.github} rel="noopener" className="text-brand-text underline underline-offset-4">
                GitHub
              </a>
              .
            </p>
          )}
        </div>
        <div className="pn-foot">
          <Link prefetch={false} href="/shipped/">
            full feed
          </Link>
          <span>public commits, releases and posts</span>
        </div>
      </section>

      <div className="mc-grid">
        <section className="pn wide" style={{ "--c": 12 } as React.CSSProperties} aria-labelledby="prod-h">
          <div className="pn-head">
            <h2 id="prod-h">Products</h2>
            <Link className="key key-ghost key-sm" href="/shop/">
              Shop
            </Link>
          </div>
          <ProductList live={live} />
          <div className="pn-foot">
            <Link href="/projects/">all {r.projects} projects</Link>
            <span>free part listed before the paid part</span>
          </div>
        </section>

        <section className="pn" style={{ "--c": 6 } as React.CSSProperties} aria-labelledby="posts-h">
          <div className="pn-head">
            <h2 id="posts-h">Writing</h2>
          </div>
          <ul className="posts">
            {posts.slice(0, 5).map((p) => (
              <li key={p.slug}>
                <Link prefetch={false} href={`/writing/${p.slug}/`}>
                  <span className="meta">
                    {formatDate(p.date)}
                    {p.readingTime ? ` · ${p.readingTime} min read` : ""}
                  </span>
                  <b>{p.title}</b>
                </Link>
              </li>
            ))}
          </ul>
          <div className="pn-foot">
            <Link prefetch={false} href="/writing/">
              all {r.posts} posts
            </Link>
            <a href="/feed.xml">RSS</a>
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
      </div>

      {topics.length > 0 && (
        <section className="mt-24" aria-labelledby="home-topics">
          <h2 id="home-topics" className="font-display text-3xl font-semibold tracking-tight">
            Browse by topic
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">Each topic gathers the posts, projects and work on it in one place.</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {topics.map((t) => (
              <li key={t.slug}>
                <Link
                  prefetch={false}
                  href={`/topics/${t.slug}/`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors hover:border-input hover:bg-accent"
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

      <SubscribeForm from="home" />

    </Shell>
  );
}
