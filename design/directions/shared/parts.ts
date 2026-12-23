/** The working pieces and drawings. Each site styles them through its own tokens; none knows about a layout. */
import { esc, day, type Thing } from "./data";

/** Drawings: 64x64, filled shapes, two token colours (currentColor and --glyph-2). */
const G: Record<string, string> = {
  phone: `<rect x="17" y="4" width="30" height="56" rx="7" fill="currentColor"/><rect x="22" y="12" width="20" height="9" rx="3" class="g2"/><rect x="22" y="25" width="20" height="14" rx="3" class="g2"/><circle cx="32" cy="50" r="4" class="g2"/>`,
  ring: `<path fill="currentColor" fill-rule="evenodd" d="M32 6a26 26 0 1 1 0 52 26 26 0 0 1 0-52Zm0 10a16 16 0 1 0 0 32 16 16 0 0 0 0-32Z"/><rect x="26" y="7.500" width="12" height="7" rx="3.500" class="g2"/>`,
  card: `<rect x="4" y="13" width="56" height="38" rx="6" fill="currentColor"/><rect x="11" y="21" width="22" height="5" rx="2.500" class="g2"/><rect x="11" y="31" width="14" height="5" rx="2.500" class="g2"/><path d="m35 37 6 6 12-14" fill="none" class="g2s" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  quote: `<path d="M8 6h36l12 12v40H8Z" fill="currentColor"/><rect x="16" y="22" width="26" height="4" rx="2" class="g2"/><rect x="16" y="32" width="32" height="7" rx="2" class="g2"/><rect x="16" y="45" width="20" height="4" rx="2" class="g2"/>`,
  dial: `<circle cx="32" cy="32" r="26" fill="currentColor"/><rect x="28.500" y="9" width="7" height="25" rx="3.500" class="g2" transform="rotate(40 32 32)"/>`,
  picture: `<rect x="5" y="9" width="54" height="46" rx="6" fill="currentColor"/><circle cx="21" cy="24" r="6" class="g2"/><path d="m10 49 15-15 9 9 8-8 13 14Z" class="g2"/>`,
  chat: `<path d="M10 8h44a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H30L16 57V44h-6a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z" fill="currentColor"/><circle cx="20" cy="26" r="4" class="g2"/><circle cx="32" cy="26" r="4" class="g2"/><circle cx="44" cy="26" r="4" class="g2"/>`,
  pendant: `<path d="M12 4c2 18 10 24 20 27C42 28 50 22 52 4" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="43" r="16" fill="currentColor"/><circle cx="32" cy="43" r="6" class="g2"/>`,
  hand: `<path d="M4 14 32 8v34L4 50Z" fill="currentColor"/><path d="m36 12 24-6v34l-24-3Z" fill="currentColor"/><circle cx="36" cy="46" r="11" class="g2"/><circle cx="36" cy="46" r="5" fill="currentColor"/>`,
  cross: `<path d="M6 10v46h52" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="m14 18 13 11 9-6 20 21" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  server: `<rect x="8" y="5" width="48" height="24" rx="6" fill="currentColor"/><rect x="8" y="35" width="48" height="24" rx="6" fill="currentColor"/><circle cx="19" cy="17" r="4" class="g2"/><circle cx="19" cy="47" r="4" class="g2"/><rect x="30" y="14.500" width="18" height="5" rx="2.500" class="g2"/><rect x="30" y="44.500" width="18" height="5" rx="2.500" class="g2"/>`,
};
export const glyph = (name: string, cls = "") => `<svg class="glyph ${cls}" viewBox="0 0 64 64" aria-hidden="true">${G[name] ?? G.card}</svg>`;

let n = 0;
/** A knob drawn over a native range input, so keyboard, touch and screen readers get the real control. */
const oven = () => {
  const id = `oven${++n}`;
  const marks = Array.from({ length: 9 }, (_, i) => `<span style="--i:${i}"><b>${i + 1}</b></span>`).join("");
  return `<div class="play play-oven" data-play="oven" style="--mark:5"><div class="knob"><span class="knob-face"><i></i></span><span class="knob-marks" aria-hidden="true">${marks}</span><input id="${id}" type="range" min="1" max="9" value="5" aria-label="Oven mark" aria-valuetext="Mark 5, 190 degrees"></div><p class="read"><label for="${id}">Mark <b data-m>5</b></label><output for="${id}"><b data-c>190</b>&thinsp;°C</output></p><p class="hint">Turn the dial.</p></div>`;
};
const vat = () => {
  const id = `vat${++n}`;
  return `<form class="play play-vat" data-play="vat"><label for="${id}">A Belgian VAT number</label><div class="field"><input id="${id}" value="BE0428759496" autocomplete="off" spellcheck="false" maxlength="16"></div><output for="${id}" class="verdict" data-ok="no">Mistyped. The last two digits should be 97.</output><p class="hint">Change a digit. This one checks Belgium; Attest knows 87 countries.</p></form>`;
};
const CHAT = ["ok", "are you home?", "ok", "ok", "ok, 10 min", "ok", "the oven has no numbers on it", "ok", "ok", "ok", "it rained the whole way", "ok", "ok", "found it, blue door on the left", "ok", "ok", "ok", "ok"];
const isOk = (s: string) => /^ok\b/.test(s);
const ok = () => `<div class="play play-ok" data-play="ok"><ul class="chat">${CHAT.map((s, i) => `<li class="${isOk(s) ? "is-ok" : ""}${i % 3 === 1 ? " mine" : ""}">${esc(s)}</li>`).join("")}</ul><button type="button" class="btn" aria-pressed="false">Leave out the “ok”</button><p class="hint">Made-up messages.</p></div>`;
const approve = () => `<div class="play play-approve" data-play="approve"><p class="ask">Your assistant wants to</p><p class="act">Set an alarm for 07:30</p><div class="btns"><button type="button" class="btn" data-a="yes">Allow</button><button type="button" class="btn quiet" data-a="no">Not now</button></div><p class="after" role="status">Nothing has changed yet.</p></div>`;
const panels = () => `<div class="play play-panels" data-play="panels"><div class="room"><button type="button" class="pane p1" style="--x:4;--y:14" aria-label="Notes window. Drag it, or use the arrow keys"><span>Notes</span><i></i><i></i><i></i></button><button type="button" class="pane p2" style="--x:50;--y:30" aria-label="Music window. Drag it, or use the arrow keys"><span>Music</span><i></i><i></i></button></div><p class="hint">Drag a window.</p></div>`;
export type Live = { generated: string; uptimeDays: number; containers: number; unhealthy: number };
const live = (l: Live) => `<div class="play play-live"><p class="lamp" data-ok="${l.unhealthy === 0}"><i></i>${l.unhealthy === 0 ? "All well" : `${l.unhealthy} need a look`}</p><p>The server has been up for <b>${l.uptimeDays} days</b> and is running <b>${l.containers} programs</b>.</p><p class="hint">Read from the machine on ${day(l.generated)}, ${l.generated.slice(11, 16)} UTC.</p></div>`;

export const play = (t: Thing, l: Live) =>
  t.play === "oven" ? oven() : t.play === "vat" ? vat() : t.play === "ok" ? ok() : t.play === "approve" ? approve() : t.play === "panels" ? panels() : t.play === "live" ? live(l) : "";
const SIZE: Record<string, [number, number]> = { "tin.webp": [720, 1282], "gifbox.webp": [960, 568], "handdesk.webp": [980, 680] };
export const picture = (t: Thing, base: string, eager = false) =>
  t.pic ? `<figure class="pic pic-${t.slug}"><img src="${base}pics/${t.pic}" alt="${esc(t.picAlt)}" width="${SIZE[t.pic][0]}" height="${SIZE[t.pic][1]}"${eager ? "" : ' loading="lazy"'}><figcaption>${esc(t.picNote)}</figcaption></figure>` : "";
export const get = (t: Thing) =>
  `${t.getHref ? `<a class="btn" href="${t.getHref}">${esc(t.getLabel)}</a>` : ""}${t.codeHref && t.codeHref !== t.getHref ? `<a class="txt" href="${t.codeHref}">See the code</a>` : ""}`;
