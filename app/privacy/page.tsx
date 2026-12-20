import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Privacy",
    description: "What this site's analytics record, the one optional cookie, and how to remove it.",
    path: "/privacy/",
  }),
  robots: { index: false },
};

const mail = <a className="link" href={`mailto:${site.email}`}>{site.email}</a>;

/** The site's own privacy page. The per-product notices (Mira, Million Dollar Mistakes) stay separate. */
export default function Privacy() {
  return (
    <LegalPage
      title="Privacy"
      effective="2026-12-20"
      sections={[
        {
          heading: "What is recorded by default",
          body: (
            <p>
              Page views and a few actions (outbound and download clicks, how far you scroll, how long a page stays
              visible, what you search for, docs buttons such as copy or ask an AI, filters, theme and search toggles,
              form submissions, and the kind and counts from the radar manifest checker — never the file text) in a
              self-hosted analytics tool. It sets no cookie and stores nothing in your browser. Without a cookie,
              visits are told apart by a keyed hash of your network address and browser that changes every month; the
              address itself is discarded, never stored. The country shown comes from the CDN's country header, not from a stored address.
              Each page view also records coarse browser details (time zone, screen size and language, light or dark
              mode, touch support, reduced-motion setting, viewport width rounded to 100 px, pixel ratio and
              connection type) and script errors. Nothing is sold, and nothing is shared except with the email service
              that delivers mail you ask for (see “The email list”). There are no advertising trackers, no session
              recordings and no heatmaps.
            </p>
          ),
        },
        {
          heading: "The email list",
          body: (
            <p>
              If you subscribe, I keep your email address on my own server and nothing else about you in the mailing
              list. I do not record your network address. When the form is accepted, my analytics tool also links your
              email address to this browser’s visit and its recorded actions, so I can see how readers found the list.
              I send a confirmation first and mail you nothing until you click it. The mail goes out through an
              email-sending service (Resend), only to deliver it. Opens and link clicks in the mails are counted as
              totals, not per person. Every mail has an unsubscribe link, and you can export or delete your record
              there or by writing to {mail}. I rely on your consent, which the confirmation click records. The address
              stays until you delete it; if you only unsubscribe, I keep it marked as unsubscribed so you are not
              mailed again. It is never sold or used for anything but these mails.
            </p>
          ),
        },
        {
          heading: "Waitlists",
          body: (
            <p>
              A few pages (for example <code>/postbox/</code>, <code>/cooking-journal/</code> and <code>/oura/</code>) have
              a waitlist, one list per product, on the same server and under the same rules as the email list, with
              two differences: there is no confirmation mail, because you agree on the form, and I write to you once,
              when the product is ready to try or when I stop. The optional “what would you pay” answer is not sent
              to the list. It goes to my analytics as free text with the product name, and because submitting the form
              links your email address to your visit there, it becomes associated with your email address in the
              analytics tool. Please put no personal details in it.
            </p>
          ),
        },
        {
          heading: "The one optional cookie",
          body: (
            <p>
              The footer has a “Remember me” button. Only if you click it, the site sets a cookie named{" "}
              <code>visitor-id</code> holding a random number, for 13 months. It lets me see that the same person came
              back, across days and networks, and joins the visits this browser already made this month to that id.
              It holds nothing about you, and it is first-party: no other site sees it. Without the click there is no
              cookie. A small card on your first visit asks once; “No thanks” is remembered in your browser’s local
              storage (a flag named <code>visitor-choice</code>) so it does not ask again.
            </p>
          ),
        },
        {
          heading: "Taking it back",
          body: (
            <p>
              Click “Forget me” in the footer to remove the cookie from your browser. Visits already recorded stay in
              the analytics tool, unlinked from the cookie. If you also shared an email address in a form, that link
              stays until you ask me to remove it; write to {mail} to have your visits and email unlinked or deleted.
            </p>
          ),
        },
        {
          heading: "Contact",
          body: <p>Yehor Hrabovskyi, {mail}.</p>,
        },
      ]}
    />
  );
}
