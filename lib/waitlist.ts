/**
 * Demand tests, 2026-11-29: one unlisted waitlist page per product candidate
 * (context/business/2026-W49-money-map.md in the workspace). Each page posts to
 * its own public single opt-in list in listmonk, so the lists count separately.
 * The UUID is the list's public identifier. A product passes at 10 sign-ups in
 * 30 days and is dropped below 3. No price, no buy button: the pages ask for
 * interest only.
 */
export const WAITLIST_FORM_ACTION = "/subscription/form";

export type WaitlistProduct = {
  slug: "postbox" | "cooking-journal" | "oura";
  name: string;
  /** listmonk list name; `lists.name` in listmonk-db */
  list: string;
  uuid: string;
  /** the `product` field of the Waymark events */
  event: string;
  lede: string;
};

export const WAITLIST: readonly WaitlistProduct[] = [
  {
    slug: "postbox",
    name: "Postbox",
    list: "Waitlist: Postbox",
    uuid: "4e6747d6-2487-4d5b-aabe-d0860ecc9551",
    event: "postbox",
    lede: "A mail control plane for AI agents: they read mail by trust tier and can only propose a send. A human approves.",
  },
  {
    slug: "cooking-journal",
    name: "Cooking journal",
    list: "Waitlist: Cooking journal",
    uuid: "a9138b37-f0b1-45b8-9ca3-b445fe6a2faf",
    event: "cooking-journal",
    lede: "A journal for your own variations and equipment settings, searchable by words or by meaning.",
  },
  {
    slug: "oura",
    name: "Oura data you own",
    list: "Waitlist: Oura data you own",
    uuid: "d0e22496-a0cd-4e99-baf4-3a60b942c07d",
    event: "oura",
    lede: "Your Oura Ring history in a database you own, with trend charts beyond the app.",
  },
];

export function waitlistProduct(slug: WaitlistProduct["slug"]): WaitlistProduct {
  const p = WAITLIST.find((w) => w.slug === slug);
  if (!p) throw new Error(`no waitlist product ${slug}`);
  return p;
}

/** The optional "what would you pay" answer: control characters and anything shaped like an email out, trimmed and capped before it is sent to Waymark. */
export const PAY_MAX = 200; // derive: the field asks for "a number, a range, or why not" (WaitlistForm), so a sentence or two
export function cleanPay(raw: string): string {
  return raw.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\S+@\S+/g, "[email removed]").trim().slice(0, PAY_MAX);
}
