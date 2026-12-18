import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildCvPdf } from "../lib/cv-pdf";
import { GET } from "../app/cv.pdf/route";

test("the CV PDF is a valid document with the record's sections", () => {
  const pdf = buildCvPdf();
  assert.ok(pdf.startsWith("%PDF-1.4\n"));
  assert.ok(pdf.trimEnd().endsWith("%%EOF"));
  assert.match(pdf, /^1 0 obj$/m);
  assert.match(pdf, /\/Type \/Catalog/);
  assert.match(pdf, /\/BaseFont \/Helvetica/);
  // Names, experience, projects, skills and education all come from lib/site.ts.
  for (const needle of ["Yehor Hrabovskyi", "Boerse Stuttgart Digital", "Projects", "Skills", "Education", "Petro Mohyla"]) {
    assert.ok(pdf.includes(needle), `the PDF contains ${needle}`);
  }
  // xref offsets point at the object headers they claim.
  const startxref = Number(pdf.match(/startxref\n(\d+)/)?.[1]);
  assert.equal(pdf.slice(startxref, startxref + 4), "xref");
  const entries = [...pdf.slice(startxref).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => Number(m[1]));
  assert.ok(entries.length >= 5);
  entries.forEach((off, i) => {
    assert.equal(pdf.slice(off, off + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`, `object ${i + 1}`);
  });
});

test("/cv.pdf answers as a PDF", async () => {
  const res = GET();
  assert.equal(res.headers.get("content-type"), "application/pdf");
  assert.match(res.headers.get("content-disposition") ?? "", /cv\.pdf/);
  const body = await res.text();
  assert.ok(body.startsWith("%PDF-1.4\n"));
  assert.ok(body.trimEnd().endsWith("%%EOF"));
});

test("the CV page is merged into Journey and its old route is gone", () => {
  assert.equal(fs.existsSync("app/cv/page.tsx"), false, "the old /cv/ page is removed");
  const journey = fs.readFileSync("app/journey/page.tsx", "utf8");
  for (const part of ["eras", "experience", "projects", "skills", "education", "era.obstacle", "job.points", "cv.pdf"]) {
    assert.ok(journey.includes(part), `Journey carries ${part}`);
  }
});

test("/cv and /cv/ redirect to /journey/ while /cv.pdf stays a file", () => {
  const caddy = fs.readFileSync("deploy/Caddyfile", "utf8");
  assert.match(caddy, /@oldcv path \/cv \/cv\//, "the redirect matches only the two page addresses");
  assert.match(caddy, /handle @oldcv \{\s*redir \* \/journey\/ permanent\s*\}/);
  assert.match(caddy, /handle \/resume\* \{\s*redir \* \/journey\/ permanent\s*\}/);
  assert.doesNotMatch(caddy, /handle \/cv\*/, "a wildcard would also swallow /cv.pdf");
  assert.ok(fs.existsSync("app/cv.pdf/route.ts"), "/cv.pdf is built as a file");
});

test("the sitemap lists Journey, not the redirected CV route", () => {
  const sitemap = fs.readFileSync("app/sitemap.ts", "utf8");
  assert.ok(sitemap.includes("/journey/"));
  assert.ok(!sitemap.includes("${base}/cv/"));
});
