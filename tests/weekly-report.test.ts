import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsLines, daysFor, parseMcpText } from "../scripts/weekly-report.mjs";

test("weeks map to the overview windows Waymark accepts", () => {
  assert.equal(daysFor(1), 7);
  assert.equal(daysFor(4), 30);
  assert.equal(daysFor(13), 90);
});

test("MCP text content is parsed as JSON and errors are raised", () => {
  assert.deepEqual(parseMcpText({ result: { content: [{ type: "text", text: "{\"ok\":true}" }] } }), { ok: true });
  assert.deepEqual(parseMcpText({ result: { content: [{ type: "text", text: "plain" }] } }), { text: "plain" });
  assert.throws(() => parseMcpText({ error: { message: "boom" } }), /Waymark MCP error/);
});

test("the report renders overview, events and business from Waymark", () => {
  const lines = analyticsLines({
    overview: {
      days: 30,
      totals: { people: 12, visits: 20, pageviews: 44, events: 9, bounceRate: 35 },
      series: [],
      topPages: [{ path: "/", views: 30, people: 12 }],
      topSources: [{ source: "Direct", visits: 10 }],
    },
    events: { summary: [{ name: "subscribe", count: 2, people: 2 }] },
    business: {
      products: [{ name: "Postbox", steps: [{ label: "Visited page", people: 4 }] }],
      newsletter: [{ label: "Clicked subscribe", people: 2 }],
      leads: [],
      totals: { identified: 3, confirmed: 2, priceAnswers: 1 },
    },
  });
  const text = lines.join("\n");
  assert.match(text, /\| 12 \| 20 \| 44 \| 9 \| 35% \|/);
  assert.match(text, /- \/ — 30 views, 12 people/);
  assert.match(text, /- subscribe — 2 \(2 people\)/);
  assert.match(text, /Postbox: Visited page 4/);
  assert.match(text, /Identified leads: 3, confirmed: 2, price answers: 1/);
});
