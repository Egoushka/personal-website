# Posts are doors, methods are living, collections are paths, and every page has a recorded purpose

Status: accepted, 2026-12-15 (owner ask, 2026-12-15: more content, a writing view that is not split by date, content that shows what changed and why, a reason for every word and element, and an AI that writes without slop from the first draft).

## Context

The site had 17 posts, four methods and a `/writing/` page that grouped posts by month. A reader with a problem could not find the post that answered it, and a reader who wanted everything saw a calendar. Methods claimed to be kept current, but a page that changes gives the reader no way to see what moved. Nothing recorded why a page existed.

Separately, every post draft written by a model needed a rewrite for AI tells: em dashes, "not X, it's Y" turns, lists of three, closing lines built to be quoted. A check after the draft removes some of them and leaves the rhythm.

## Decision

- **Posts are doors.** A post is dated and tells one story. It changes only by correction (`updated`, `correction`). Its job is to get a reader in.
- **Methods are living.** A method carries a `changes` list in its frontmatter: the claim, what it said, what it says now, why, the evidence and the date, newest first. The page prints the list under the body and links an issue form so a reader can propose a change. `npm run validate` fails a method with no `changes`, an entry missing its reason or evidence, or entries out of order.
- **Collections are paths.** `content/collections/<slug>.md` holds a reader's question, the posts that answer it in reading order with a line on why each is there, and the methods that hold the current advice. `/writing/` opens with the collections and lists every post below them. A post's "next read" is the next post on its path unless its `related` field names another. `npm run validate` fails a collection with fewer than two posts, an unknown slug, a missing note, and any published post that is in no collection.
- **Every page has a recorded purpose.** `docs/page-purposes.md` has one row per route: job, reader, next step, evidence. `npm run validate` fails a route with no row and a row with no route. "Evidence: none yet" is allowed and marks a page to instrument or cut.
- **The model writes to the anti-slop rules from the first sentence.** The workspace rule `## Prose` (global instructions, pull request 2699) and the `post` skill, `new-post.mjs`, the batch workflow and the post README now say: read `skills/stop-slop` and its references before drafting, and keep them in view. The pass after the draft stays as a backstop and is not the method.

## Why the anti-slop step comes first

Model text overuses a small set of words and shapes, and the overuse is large enough to measure. Kobak et al. found that the vocabulary of PubMed abstracts shifted after 2022 toward style words that models favour (arxiv.org/abs/2406.07016). The Antislop paper reports patterns that appear over 1,000 times more often in model text than in human text, and builds its remedy into generation, by suppressing the patterns while the model samples (arxiv.org/abs/2510.15061). "Measuring AI Slop in Text" studies how to score the problem (arxiv.org/abs/2509.19163). The common point is that the habits belong to the generation, so the rules have to be in context while the text is produced. A reviewer reading afterwards sees the symptoms, and the rewrite then has to fight the rhythm of the first draft.

## Cost accepted

- A method's text and its `changes` list change in the same pull request, which is one more thing to write. The validator makes the omission visible, and it cannot judge whether the reason is a good one.
- A new post needs a line in a collection before it publishes. A post that fits no path forces a decision: write a new collection or ask whether the post belongs on the site.
- Reading the anti-slop rules before drafting costs context on every post. The measured alternative is rewrites.
- The page-purpose registry is prose. The validator checks that a row exists and is filled in, and has no way to check that the job is the right one.
- `Evidence: none yet` on most rows means the site cannot yet say which pages work. Instrumenting them is a separate decision.

## Not decided here

Whether posts should exist at all. This ADR keeps them as the entry point and moves the lasting advice to methods. If the evidence column shows that readers arrive through collections and methods and never through posts, that question comes back with data.
