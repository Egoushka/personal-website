import Shell from "@/components/Shell";
import PageHead from "@/components/PageHead";
import WaitlistForm from "@/components/WaitlistForm";
import type { WaitlistProduct } from "@/lib/waitlist";

type Link = { href: string; label: string };

/**
 * One unlisted waitlist page of the demand tests (lib/waitlist.ts). The mock is
 * drawn from the repo's README with invented data and says so: no real mail,
 * recipe or health reading is shown.
 */
export default function WaitlistPage({
  product,
  what,
  who,
  status,
  mock,
  mockCaption,
  links,
  note,
}: {
  product: WaitlistProduct;
  what: string[];
  who: string;
  status: string;
  mock: React.ReactNode;
  mockCaption: string;
  links?: Link[];
  note?: string;
}) {
  const h = (s: string) => `${product.slug}-${s}`;
  return (
    <Shell>
      <PageHead title={product.name} eyebrow="Waitlist" lede={product.lede} />
      <div className="max-w-2xl space-y-10 border-t py-10">
        <section aria-labelledby={h("what")} className="space-y-4 text-lg leading-relaxed">
          <h2 id={h("what")} className="text-sm font-medium text-muted-foreground">What it does</h2>
          {what.map((t) => <p key={t}>{t}</p>)}
        </section>
        <section aria-labelledby={h("mock")} className="space-y-3">
          <h2 id={h("mock")} className="text-sm font-medium text-muted-foreground">What it looks like</h2>
          <div className="rounded-lg border bg-card p-4 text-sm">{mock}</div>
          <p className="text-sm text-muted-foreground">{mockCaption}</p>
        </section>
        <section aria-labelledby={h("who")} className="space-y-4 text-lg leading-relaxed">
          <h2 id={h("who")} className="text-sm font-medium text-muted-foreground">Who it is for</h2>
          <p>{who}</p>
        </section>
        <section aria-labelledby={h("status")} className="space-y-4 text-lg leading-relaxed">
          <h2 id={h("status")} className="text-sm font-medium text-muted-foreground">Where it stands</h2>
          <p>{status}</p>
          {links && (
            <ul className="list-disc space-y-1 pl-6">
              {links.map((l) => (
                <li key={l.href}><a className="link" href={l.href} rel="noopener">{l.label}</a></li>
              ))}
            </ul>
          )}
          {note && <p className="text-sm text-muted-foreground">{note}</p>}
        </section>
        <section aria-labelledby={h("join")} className="space-y-4">
          <h2 id={h("join")} className="text-sm font-medium text-muted-foreground">Join the waitlist</h2>
          <p className="text-lg leading-relaxed">
            There is nothing to buy and no price yet. I am counting how many people want this before I decide whether to
            build it further. Leave your email and I will write once.
          </p>
          <WaitlistForm product={product} />
        </section>
      </div>
    </Shell>
  );
}
