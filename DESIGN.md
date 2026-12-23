---
name: hrabovskyi.online
description: Portfolio, blog and product site for small tools that make AI agents checkable. Dark first, mission-control: bold mono figures, key-cap buttons, one green-teal accent, data shown as data.
colors:
  background: "oklch(0.165 0.008 255)"   # n1, dark is the default theme
  card: "oklch(0.19 0.008 255)"          # n2
  muted: "oklch(0.225 0.009 255)"        # n3
  accent: "oklch(0.255 0.01 255)"        # n4, hover and current surfaces, not a colour
  border: "oklch(0.32 0.012 255)"        # n6, decorative: cards, rules, table lines
  input: "oklch(0.58 0.012 255)"         # n9, the edge of every control, over 3:1
  muted-foreground: "oklch(0.79 0.008 255)"  # n11, 10.0:1, metadata and labels
  foreground: "oklch(0.955 0.004 255)"   # n12, 16.9:1
  brand: "oklch(0.74 0.14 165)"          # a9, links, the current item, focus
  brand-foreground: "oklch(0.165 0.008 255)"  # 8.0:1 on brand
  brand-text: "oklch(0.82 0.11 165)"     # a11, 10.7:1
  success: "oklch(0.78 0.15 152)"
  warning: "oklch(0.82 0.13 80)"
  info: "oklch(0.76 0.12 250)"
  caution: "oklch(0.74 0.15 25)"
  light-background: "oklch(0.992 0.002 255)"
  light-foreground: "oklch(0.21 0.012 255)"   # 17.3:1
  light-muted-foreground: "oklch(0.47 0.012 255)"  # 6.7:1
  light-border: "oklch(0.88 0.008 255)"
  light-brand: "oklch(0.52 0.16 165)"    # a9, white on it 4.8:1
  light-brand-text: "oklch(0.47 0.15 165)"  # 5.8:1
typography:
  body:    { fontFamily: "Inter", fontSize: "16px", fontWeight: 400, lineHeight: "24px" }
  label:   { fontFamily: "Inter", fontSize: "12px", fontWeight: 500, lineHeight: "16px" }
  ui:      { fontFamily: "Inter", fontSize: "14px", fontWeight: 500, lineHeight: "20px" }
  figure:  { fontFamily: "JetBrains Mono", fontSize: "32px", fontWeight: 650, lineHeight: "36px" }
  heading: { fontFamily: "Bricolage Grotesque", fontSize: "30px", fontWeight: 600, lineHeight: "36px" }
  display: { fontFamily: "Bricolage Grotesque", fontSize: "48px", fontWeight: 600, lineHeight: "52px" }  # the home h1; 34px at 375
rounded: { sm: "6px", md: "8px", lg: "10px", xl: "14px", pill: "999px" }
spacing: { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px" }
components:
  key-primary: { backgroundColor: "{colors.brand}", textColor: "{colors.brand-foreground}", rounded: "{rounded.md}", height: "36px" }
  key: { backgroundColor: "{colors.card}", textColor: "{colors.foreground}", rounded: "{rounded.md}", height: "36px" }
  link: { textColor: "{colors.brand-text}" }
  chip: { height: "26px", padding: "4px 10px", rounded: "{rounded.md}", typography: "{typography.label}" }
---

# hrabovskyi.online design

This file is the design contract for agents. `.claude/rules/styling.md` gives the implementation rules, and `app/globals.css` holds the tokens. When they disagree with this file, the CSS and the rules file win, and this file must be updated in the same PR. The `ui-design` skill reads this file before any change to how the site looks.

## Overview

A personal product site. It shows working tools and their live numbers rather than a CV. It is dark first, calm and precise, and uses one accent colour (green-teal, hue 165). Its loudest elements are real figures and product names.

## Colors

- The frontmatter holds the dark set, which is the default. The `light-*` keys are the light set, with the same roles. A stored `data-theme` wins; otherwise the OS decides.
- Tokens are OKLCH: twelve neutral steps (n1 page to n12 ink) and an accent ramp (a3 to a11). Light and dark use the same names, in the Radix 12-step roles. `brand` (green-teal) is the only colour. It is used for links, the current item and focus. Status colours always sit beside a word or a shape, never alone.
- `accent` is a hover and current surface, not a hue. `border` is decorative; `input` is the edge of every control at 3:1 or more.
- The contrast ratios next to each token in `globals.css` are floors.

## Typography

- Inter (`font-sans`) is used for all text. Bricolage Grotesque (`font-display`) is for page titles only, and never below about 26 px. JetBrains Mono (`font-mono`, self-hosted) is for figures, paths, hashes and code only.
- There are three weight jobs: body at 400, UI and labels at 500, and emphasis (figures, product names, headings) at 600 or heavier.
- Labels are in sentence case, not ALL CAPS with tracking.

## Layout

- Widths come from `lib/layout.ts`: pages are `max-w-7xl` and docs are `max-w-[90rem]`, with one gutter. Prose stops at `max-w-2xl` to `3xl`.
- Spacing is on a 4 px grid: tight inside a group, generous between groups. Panels in a row size to their content, so no panel ends in a blank strip.

## Elevation & Depth

Flat surfaces separated by tone (`background`, `card`, `muted`) and hairline `border`. Shadows, where used, are soft and from one vocabulary.

## Shapes

`--radius` is 10 px, with `sm`, `md` and `xl` derived from it. Pills are fully rounded only when the controls around them are not.

## Components

- shadcn/ui on Tailwind v4 (ADR 0007), copied into `components/ui/`. Interface icons come from Lucide paths in `components/ui/icons.tsx`.
- Focus is a visible 2 px `ring`. Targets are 24 × 24 px or larger. `prefers-reduced-motion` stops every animation.
- Status chips are about 26 px tall with semibold labels. The primary button is a solid key-cap with a lit top edge and a 1 px press; a secondary call to action is a neutral key.
- **Bench** (home, `components/bench/`): every thing, in one lane per thread. The lanes are one table: every rule, band and tint starts on the page's content edge, the headline's, and the text inside stands one 16 px padding in. A lane opens with a heading strip in `card` tone with its count, which also closes the lane above it, so no gap is left between them. A lane is not a card. The hero keeps 48 px clear above the bench heading.
  - **Piece**: a thing you can pick, with no surface, border or shadow of its own. The three front pieces of a lane stand on one open rail, split by hairlines: the question first, the drawing of its figure, the figure (32 px mono) with its unit under it (14 px), then state glyph, name and state word. The four rows align across the rail (subgrid). The other pieces are a shelf under it, one full-width row each: state glyph and name in one column, the thing's question in the next at 14 px, because the question is the reason to pick it. Below 760 px the question goes under the name. A piece with no figure says "Not answered yet" over an unmarked rule. Picked, a piece takes a quiet `brand` tint and a 2 px `brand` line on its top edge. The state glyph keeps the status colour (green Running, amber Building, muted Paused); the shape and word carry the meaning.
  - **Hand**: the picked thing on a quiet `brand`-tinted panel, built as one instrument: name, shape and the primary key to its dossier (the only solid key on the fold; Source and the hero links are neutral). It adds to its piece and never repeats it. A front piece already shows its question, figure and drawing, so its hand is a **rack**: up to three of the thing's other `readings` on a plate in the page's own tone, one row each, the label on the left, then a 24 px mono figure with one `brand` block or tick for each unit when it is a countable share or count. A reading that restates the headline is left out, and a value with no figure is set in 16 px semibold. A shelf piece shows only its question, so its hand has the question, the figure, the drawing at full size with its labels and its source on the plate, then a small bank of readings (20 px). Each reading has its source in the title. Last, short log rows on the rack's label column: now, still open, last change, and for a front piece the evidence behind its figure, never truncated. "Now" is the opening of "Where it stands"; the dossier has all of it. The hand is a sticky column of its own from 1100 px and opens under the picked row below that. One thing is in hand from the first paint.
  - `FigureMarks` is the bench's instrument, drawn from the headline figure and its unit only. A share or score is a rule of ticks with the comparison on a second rule; "82.9% fewer" draws what is left against the whole and brackets the gap between the two, labelled "82.9% fewer" in the hand, so the drawing shows the printed figure and nobody subtracts. "A of B" is one cell each, a small count is slots wired to what they share, a count up to 240 is one tick each, days are blocks, and a time is a ruler. A larger count is not drawn. The marks are ink at rest and `brand` on the picked piece and in the hand. The text beside it carries the meaning; the drawing is hidden from screen readers.
  - It is a native radio group: arrows move, Tab goes to the hand, and it works without JavaScript.
  - The one authored motion: when a live figure lands, its thing's glyph pulses once for 600 ms. Under `prefers-reduced-motion` the figure swaps with no pulse.
- **Dossier** (`/projects/<slug>/`, `components/thing/`): Answer today holds the headline at 40 px mono, its labelled `FigureMarks` in `brand` and its evidence; that row does not appear again under Proofs. The four top sections flow in markup order (Answer today, Where it stands, What it is, At a glance) through a CSS multi-column summary on wide screens: standard columns balance them without measuring text or choosing a layout in JavaScript, and each section stays whole. Proofs take the second rail of the log while questions, decisions and updates stack beside them. Proofs set every figure in a value at 24 px mono (650) and its words at 16 px Inter, whatever the value's length. Evidence lines are 14 px. Section headings are 20 px.
- State is a shape with a word: a filled circle is Running, half is Building, an empty ring is Paused. Where a shelf piece shows the shape alone, the legend and the accessible name carry the word.
- Panels (`.pn`) have a head, a body and a foot, and size to their content. Live figures read `status.json` and fall back to a dated static value, so the page is complete without JS.

## Do's and Don'ts

- Do mark anything not measured live as "simulated" or give it its read date.
- Do make the number a page exists to show the loudest thing in its tile: bold (about 650), tabular and mono at about 32 px, with its label smaller and muted.
- Do underline a linked figure on hover and focus only, or with a faint dotted line.
- Don't put coloured `border-left` rails on list items, cards or callouts. Separate items with space and type.
- Don't set a secondary call to action as a heavy, saturated accent block.
- Don't use template chrome: an eyebrow above every heading, a "→" on every link, or " · " joining meta on every line.
- Don't stagger a rise entrance on every panel. Use one authored moment per page.

- Don't put a figure on the home page that does not belong to a thing or a product the visitor can open.

## Kept on purpose

Decisions Yehor approved. A refinement may not weaken any of them (`ui-design` critique gate, row R1). Add an entry, dated, when he approves something specific, and never delete one: record a reversal as a new entry.

- 2026-11-11 (PR #87, mission-control round 2, 56f4e24): liked overall. It is the reference identity for refinements of that direction.
- 2026-11-11 (PR #87, 56f4e24): KPI figures are bold mono (600) and the loudest thing in their tile. The ccaaeb4 tuning pass made them thin and underlined, and he rejected it ("bold was nice").
- 2026-11-11 (PR #87, 56f4e24): status pills have height: 24 px or more with vertical padding. The 22 px version was cramped.
- 2026-11-11 (PR #87, ccaaeb4): list items carry no coloured left rails ("ugly").
- 2026-11-11 (PR #87, 56f4e24): the heavy solid green "How partnering works" button was too much. Secondary calls to action stay out of a full accent fill.
- 2026-11-11 (PR #87, round 1): Ledger and Editorial were rejected as generic, static and CV-first. Window was the most adequate.
- 2026-11-11 (PR #87, blocks): the movable-blocks canvas belongs in a hidden "flying website" easter egg, not the main UI.
- 2026-11-15 (flying-website PR): the easter egg is built. Five theme-toggle clicks within 1.5 s each load `/flying.js` (lazy; no cost before); blocks lift and can be dragged or moved with arrow keys on their grip; Escape or "Land the site" restores the page. It stays hidden: no nav entry, no hint in the UI. Value check: Waymark event `flying-website`, counted after 4 weeks.
- 2026-11-11 (PR #87 port, this PR): the mission-control direction is live on the site. KPI figures are bold (about 650), mono, about 32 px, with no always-on underline. Status chips are about 26 px with semibold labels. The primary button is a solid key-cap with a lit edge and a 1 px press, and "How partnering works" is a neutral key.
- 2026-11-11 (this PR): no green left rails on list items; one Lucide icon per partner channel; no 01-04 numbers; no blank strips in panels; no eyebrows, no staggered rise, minimal arrows and " · " joins.
- 2026-11-11 (this PR): Inter for text, Bricolage Grotesque for titles only (never below about 26 px), system mono for figures, paths and hashes. Spacing base is 4 px. Pulses stop under prefers-reduced-motion. No horizontal scroll at 375. The site shows no location.
- 2026-11-11 (this PR): the Blocks canvas is not the main UI and the prototype's "Tune this page" dialog is not ported.
- ADR 0007: shadcn/ui on Tailwind v4, with tokens in `app/globals.css`.
- `.claude/rules/styling.md`: dark is the default; the green-teal `brand` is the one colour; Inter for text and Bricolage Grotesque for titles only.
- 2026-12-23 (Workbench): the 2026-11-11 status pill holds on every page but the bench: 26 px, bordered, semibold, now with the state's shape inside (`StatusBadge`). The bench keeps the bare shape and word on its rows. No new surface names a city, so the 2026-11-11 location entry needs no exception.
- 2026-12-23 (Workbench): figures, paths and hashes use the self-hosted JetBrains Mono in place of system mono, so the loud figures read the same on every platform. Inter for text and Bricolage Grotesque for titles only are unchanged.

## Changelog

- 2026-11-11: this PR supersedes the content of #89 (merged, its branch deleted). The hex tokens and the amber `brand` there are replaced by the OKLCH mission-control tokens above. The 2026-11-11 Kept-on-purpose entries from #89 are unchanged, and the "24 px or more" chip height is now about 26 px.
- 2026-12-06 (stats panel PR): the homepage gains one wide panel, "What people pull": public counts only (NuGet and release downloads, stars) in the existing KPI tile and bar styles. Traffic and referrers are the owner's and never reach the public file.
- 2026-12-08 (site value sweep): every block on the home page must give a visitor something to use, read or reach. Removed from home: the "Right now" tiles, "The box", "Coding time", the "Shipping, from GitHub" commit feed, the word count in the Writing head and the closing lines-of-code line; a "What is here for you" link block takes the tiles' place and Products goes full width. "What people pull" moves to the top of /stats/, each figure labelled with what it shows (NuGet totals include CI restores; stars stay in the table only). The header shows the name once (monogram gone) and the footer links /stats/ instead of repeating the domain.
- 2026-12-23 (Workbench): the home page opens on the bench, all things in three lanes with one in hand, in place of the "What is here for you" links, the picked project cards, the thread list, the shipped feed and the Writing panel. `/projects/` is titled "Things" and each row leads with its question. This supersedes 2026-12-08 in part: that sweep removed "The box", "Right now" and the commit feed from home because they only reported on the owner. The bench brings live figures and last changes back only as evidence on a thing the visitor can open. The removed panels stay removed, and `npm run check` keeps asserting it (R-43, WB-4). The home h1 goes from 56 to 48 px so the first lane is in view at 1280 × 800. The hero keeps two columns (title left, lede and keys right) so the bench starts higher. Lanes are flat bands with hairline rules rather than nested cards; front pieces lead with their question on one open rail, the rest are rows that pair a name with its question, state glyphs use the status colours beside shape and word, and the picked piece and hand take a quiet brand tint. The signature is the instrument: `FigureMarks` draws each headline figure from its own value, small on a front piece, and labelled in the hand of a shelf piece. A front piece's hand never repeats its figure: it is a rack of the thing's other readings, because the same result told twice wasted the panel. It keeps prose to three log rows, because stacked small paragraphs read as wordy. Bench figures are 32 px with the unit under them at 14 px, so figures and captions line up across the rail. The dossier key is the one solid key on the fold, and both hero links are neutral. Figures and paths use the self-hosted JetBrains Mono, so the loud numbers read the same on every platform.
- 2026-12-23 (Workbench, critique pass): dossiers get the pill, the bench drawing and 24 px proof figures back, and lose the headline's second copy. Things cards say what a thing does again, under its question. Stories open newest first, and no nav section is lit on them. The hero says what is built and for whom. The hand's column runs past the last lane instead of the page being padded for it.
- 2026-12-23 (Workbench, CSS cleanup): the dossier's height-estimating layout chooser is gone; a two-column CSS flow balances the summary, and semantic `.dossier-*` classes hold the log, facts and further reading. Shared type/weight tokens (`text-note`, `text-subtitle`, `font-figure`) replace one-off arbitrary sizes, `FigureMarks` uses grid auto-flow instead of per-count inline variables, and the bench's hand column is named in local variables. No visual change is intended.
