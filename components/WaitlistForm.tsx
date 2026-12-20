"use client";

import { useEffect, useState } from "react";
import { PAY_MAX, WAITLIST_FORM_ACTION, cleanPay, type WaitlistProduct } from "@/lib/waitlist";

type State = "idle" | "sending" | "done" | "error";

const field =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground";

function track(name: string, data: Record<string, string>) {
  (window as unknown as { waymark?: { track: (n: string, d?: Record<string, string>) => void } }).waymark?.track(name, data);
}

function identify(email: string) {
  (window as unknown as { waymark?: { identify: (email: string) => void } }).waymark?.identify(email);
}

/**
 * Posts to listmonk's public form on this origin with fetch. Without JS the
 * form posts natively (listmonk then also receives the optional `pay` field,
 * which it ignores) and shows its own confirmation page. The price answer
 * never goes to listmonk from the script: it is an analytics event with the
 * product and the text only, and success identifies the address, so it is
 * linked to the email in analytics (stated on /privacy/ and under the form).
 */
export default function WaitlistForm({ product }: { product: Pick<WaitlistProduct, "name" | "uuid" | "event"> }) {
  const [state, setState] = useState<State>("idle");
  const id = `wl-${product.event}`;

  useEffect(() => {
    track("waitlist-view", { product: product.event });
  }, [product.event]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "");
    const pay = cleanPay(String(fd.get("pay") ?? ""));
    fd.delete("pay");
    setState("sending");
    try {
      const res = await fetch(WAITLIST_FORM_ACTION, { method: "POST", body: fd });
      if (res.ok) {
        track("waitlist-signup", { product: product.event });
        if (pay) track("waitlist-pay", { product: product.event, answer: pay });
        identify(email);
      }
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="rounded-lg border p-5">
        <p className="font-medium">You are on the list.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          I will write once when {product.name} is ready to try, or to say I stopped. Every email has an unsubscribe link.
        </p>
      </div>
    );
  }

  return (
    <form action={WAITLIST_FORM_ACTION} method="post" onSubmit={submit} className="space-y-4">
      <input type="hidden" name="l" value={product.uuid} />
      {/* listmonk's honeypot: real visitors leave it empty. */}
      <input type="text" name="nonce" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div>
        <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium">Email</label>
        <input id={`${id}-email`} className={field} type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
      </div>
      <div>
        <label htmlFor={`${id}-pay`} className="mb-1.5 block text-sm font-medium">
          Interested? Tell me what you would pay, if anything <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input id={`${id}-pay`} className={field} type="text" name="pay" maxLength={PAY_MAX} autoComplete="off" placeholder="A number, a range, or why not" />
        <p className="mt-1.5 text-sm text-muted-foreground">
          Only a guess to help me decide, not a price and not a promise. It is kept in my analytics with your visit
          and, once you submit, linked to your email there. Please put no personal details in it.{" "}
          <a className="link" href="/privacy/">Details</a>
        </p>
      </div>
      <div className="flex items-start gap-3">
        <input id={`${id}-consent`} type="checkbox" required className="mt-1 size-5 shrink-0" />
        <label htmlFor={`${id}-consent`} className="text-sm leading-relaxed">
          I agree to get an email about {product.name} at this address, once when it is ready to try or when I stop. I can
          unsubscribe at any time.
        </label>
      </div>
      <button
        type="submit"
        data-umami-event="waitlist-submit"
        data-umami-event-product={product.event}
        disabled={state === "sending"}
        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md bg-brand px-6 text-sm font-medium text-brand-foreground shadow-xs hover:bg-brand/90 disabled:opacity-50"
      >
        {state === "sending" ? "Sending…" : "Join the waitlist"}
      </button>
      {state === "error" && (
        <p role="alert" className="text-sm text-caution">
          That did not go through. Check the address and try again.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Privacy: your email is stored on my own server, not sold or shared, and kept only as an unsubscribed marker if you unsubscribe, and deleted if you ask me to.
      </p>
    </form>
  );
}
