import Link from "next/link";
import type { ReactNode } from "react";
import { DOCS_PAGES } from "./docs-pages";
import { TocPlayhead } from "./TocPlayhead";
import { Icon } from "@/components/icons/Icon";

export interface TocItem { id: string; title: string }

/** Article frame: h1, lead, "On this page" (collapsible below 1024 px), prev/next. Section headings are written as <h2 id> by the page. */
export function DocArticle({ path, title, lead, toc, children }: { path: string; title: string; lead: ReactNode; toc: TocItem[]; children: ReactNode }) {
  const i = DOCS_PAGES.findIndex((p) => p.href === path);
  const prev = i > 0 ? DOCS_PAGES[i - 1] : undefined;
  const next = i >= 0 && i < DOCS_PAGES.length - 1 ? DOCS_PAGES[i + 1] : undefined;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_200px]">
      <article className="min-w-0 max-w-3xl" data-testid="docs.article">
        <h1 className="m-0 text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight [font-stretch:110%] [text-wrap:balance]">{title}</h1>
        <p className="mt-3 max-w-[72ch] text-lg leading-relaxed text-ink-2">{lead}</p>
        <details className="mt-4 border-y border-rule py-2 lg:hidden"><summary className="cursor-pointer text-sm font-medium">On this page</summary>
          <TocList toc={toc} /></details>
        <div className="docs-prose mt-6 text-[1.0625rem] leading-relaxed">{children}</div>
        <nav aria-label="Previous and next" className="mt-12 flex justify-between gap-4 border-t-2 border-ink pt-4" data-testid="docs.prevnext">
          {prev ? <Link href={prev.href} className="inline-flex items-center gap-1"><Icon name="previous" size={16} />{prev.label}</Link> : <span />}
          {next ? <Link href={next.href} className="inline-flex items-center gap-1">{next.label}<Icon name="next" size={16} /></Link> : <span />}
        </nav>
      </article>
      <aside className="hidden lg:block">
        <nav aria-label="On this page" data-testid="docs.toc" className="sticky top-6 text-sm">
          <p className="m-0 mb-2 font-semibold">On this page</p>
          <TocPlayhead toc={toc} />
        </nav>
      </aside>
    </div>
  );
}

function TocList({ toc }: { toc: TocItem[] }) {
  return <ul className="m-0 mt-2 list-none space-y-1 p-0 text-sm">{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title}</a></li>)}</ul>;
}

export function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id} className="mt-12 scroll-mt-6 text-2xl font-bold [font-stretch:108%]">{children}</h2>;
}
export function Callout({ kind = "info", title, children }: { kind?: "info" | "warn"; title: string; children: ReactNode }) {
  return (
    <div role="note" className={`my-5 border-l-4 bg-bench px-4 py-3 text-base ${kind === "warn" ? "border-ink" : "border-edge"}`}>
      <p className="m-0 flex items-center gap-2 font-semibold"><Icon name={kind === "warn" ? "warning" : "info"} size={16} />{title}</p>
      <div className="mt-1 text-ink-2">{children}</div>
    </div>
  );
}
