import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import StatusBadge from "@/components/StatusBadge";
import type { Status } from "@/components/thing/StatusGlyph";

/** What the thing is called, where it stands, what it asks, and one line on what it is. */
export default function ThingHeader({
  name,
  status,
  question,
  summary,
  lane,
}: {
  name: string;
  status: Status;
  question?: string;
  summary: string;
  lane?: { name: string; href: string };
}) {
  return (
    <header className="pt-8 pb-8 md:pt-10">
      <Breadcrumb data-pagefind-ignore>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/projects/">Things</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            {lane ? <BreadcrumbLink href={lane.href}>{lane.name}</BreadcrumbLink> : <BreadcrumbPage>{name}</BreadcrumbPage>}
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="font-display text-4xl leading-10 font-semibold tracking-tight wrap-anywhere md:text-5xl md:leading-[1.08]">{name}</h1>{" "}
        <StatusBadge status={status} />
      </div>
      {question && <p className="mt-3 max-w-3xl text-xl leading-7 font-semibold text-balance md:text-2xl md:leading-8">{question}</p>}
      <p className="mt-3 max-w-3xl text-base leading-6 text-pretty text-muted-foreground">{summary}</p>
    </header>
  );
}
