import { buildCvPdf } from "@/lib/cv-pdf";

export const dynamic = "force-static";

/** /cv.pdf: the downloadable CV, generated at build time from lib/site.ts. */
export function GET() {
  return new Response(buildCvPdf(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="yehor-hrabovskyi-cv.pdf"',
    },
  });
}
