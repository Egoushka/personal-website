import { site, experience, education, projects, skills } from "./site";
import { formatSpan } from "./dates";

/**
 * The downloadable CV: the same record the Journey page carries, written at
 * build time to a plain PDF. No dependency and no browser print dialog, so
 * /cv.pdf is a real file served with a 200.
 */

type Block = { text: string; bold?: boolean; size?: number; gapBefore?: number };

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 50;
const BOTTOM = 50;

/** PDF built-in fonts are WinAnsi; keep the text ASCII so byte offsets and widths agree. */
function ascii(s: string): string {
  return String(s)
    .replace(/[—–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/·/g, "|")
    .replace(/→/g, "->")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "?");
}

const escapePdf = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

function wrap(text: string, size: number, bold = false): string[] {
  const maxChars = Math.max(12, Math.floor((PAGE_W - MARGIN * 2) / (size * (bold ? 0.56 : 0.5))));
  const words = ascii(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (`${line} ${word}`.length <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
    while (line.length > maxChars) {
      lines.push(line.slice(0, maxChars));
      line = line.slice(maxChars);
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function cvBlocks(): Block[] {
  const blocks: Block[] = [];
  const push = (text: string, opts: Omit<Block, "text"> = {}) => blocks.push({ text, ...opts });
  const heading = (text: string) => push(text, { bold: true, size: 13, gapBefore: 14 });
  const sub = (text: string, gapBefore = 8) => push(text, { bold: true, size: 10.5, gapBefore });

  push(site.name, { bold: true, size: 20 });
  push(site.role, { size: 11, gapBefore: 2 });
  push(
    `${site.email} | ${site.domain} | github.com/${site.githubHandle} | linkedin.com/in/${site.linkedinHandle} | ${site.location}`,
    { size: 8.5, gapBefore: 2 },
  );

  heading("Experience");
  for (const job of experience) {
    sub(`${job.company} - ${job.role}`, 9);
    const meta = [job.focus, job.location, job.mode].filter(Boolean).join(" | ");
    push(`${formatSpan(job, "numeric")}${meta ? ` | ${meta}` : ""}`, { size: 9 });
    const keep = job.printBullets ?? 0;
    for (const pt of job.points.slice(0, keep)) push(`- ${pt.text}`, { size: 9.5, gapBefore: 1 });
  }

  heading("Projects");
  for (const p of projects) {
    sub(`${p.name}${p.lang ? ` (${p.lang})` : ""}`, 8);
    if (p.tech?.length) push(p.tech.slice(0, 6).join(" | "), { size: 8.5 });
    push(p.resumeLine ?? p.summary, { size: 9 });
  }

  heading("Skills");
  for (const group of skills) {
    sub(group.group, 6);
    push(group.items.map((s) => s.name).join(", "), { size: 9 });
  }

  heading("Education");
  for (const e of education) {
    sub(e.school, 6);
    push([e.when, e.degree, e.detail].filter(Boolean).join(" | "), { size: 9 });
  }

  return blocks;
}

/** Build a valid, dependency-free PDF 1.4 document. */
export function buildCvPdf(): string {
  const blocks = cvBlocks();
  const pages: string[] = [];
  let ops: string[] = [];
  let y = PAGE_H - MARGIN - 20;

  const newPage = () => {
    pages.push(ops.join("\n"));
    ops = [];
    y = PAGE_H - MARGIN;
  };

  for (const b of blocks) {
    const size = b.size ?? 10;
    const leading = size + 4;
    if (b.gapBefore) y -= b.gapBefore;
    for (const line of wrap(b.text, size, b.bold)) {
      if (y - leading < BOTTOM) newPage();
      const font = b.bold ? "F2" : "F1";
      ops.push(`BT /${font} ${size} Tf ${MARGIN} ${y.toFixed(1)} Td (${escapePdf(line)}) Tj ET`);
      y -= leading;
    }
  }
  pages.push(ops.join("\n"));

  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 5 + i * 2);
  objects.push(`<< /Type /Catalog /Pages 2 0 R >>`);
  objects.push(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);

  pages.forEach((content, i) => {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}

