# A project's living facts are atoms attached to it, and a post is earned

Status: accepted. Amends [ADR 0009](0009-a-note-is-a-short-post.md).

Everything small had to become a post or stay unwritten. A measured figure, a choice
and its price, or a question still open was told inside a post, dated by that post,
and lost to anyone looking at the project. The project page meanwhile carried one
hand-kept line about where it stood, and home had its own list of picks in a third
file.

So a **thing** is a project in `lib/site.ts` or a method in `content/methods/`, and an
**atom** is one small dated piece attached to it: an update, a proof, a decision or a
question. An atom is a file in `content/things/<thing>/`, with an anchor on the thing's
page and no title, topics or page of its own. `also` shows it on other things.
`content/things/<project>/index.md` holds what the project asks, the figure in front,
whether it is on the bench, and where it stands. It replaces `Project.phase` and
`lib/editorial.ts`. A post keeps its file and its URL, and beside a thing it is called a
story.

- **Identity stays in `lib/site.ts`.** Scripts and tests read that file as text, and the
  CV depends on it. Moving it would change no page.
- **Readings stay there too, undated.** They have a source and no date, and inventing
  dates would break the evidence rule. A reading moves to a proof atom when its value
  next changes. One label is never both.
- **The evidence is in the atom.** A proof always names a source, a ref or a story, and
  any other atom does when it states a figure. With a story as its evidence, every
  number in the atom must be in that post, which already passed its evidence pack.
  `lib/atoms.mjs` holds the rules, and `npm run validate` fails on them.
- **A private project gives nothing away.** Its atoms have no ref, repository URL, path
  or commit, and `lastChange` never reads its commits or releases.
- **The bench is picked, three per thread.** Newest first was rejected: nine posts share
  the date 2026-12-22, so a tie-break would have chosen the front of the site.

ADR 0009 says short findings are posts of kind `note`, and `/notes/` lists them. A short
finding about one thing is an atom now, and `/notes/` lists the atoms. Posts of
kind `note` are listed with the other stories on `/writing/`, and the one published keeps
its URL and its kind.

The costs accepted: a project's facts are in two places, `lib/site.ts` and
`content/things/`. An atom drawn from a post repeats a figure the post states, so a
correction to the post has to reach both; the validator catches it when the number
leaves the post. The 33 questions are written, not measured, and only a reader can say
whether they are the right ones.
