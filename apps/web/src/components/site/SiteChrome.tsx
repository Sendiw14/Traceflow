import Link from "next/link";
import type { ReactNode } from "react";
import { Lettering, Mark } from "@/components/brand/Mark";

export const GITHUB = "https://github.com/Sendiw14/Traceflow";
export const LICENSE_URL = `${GITHUB}/blob/main/LICENSE`;

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2 text-ink no-underline" aria-label="traceflow, home">
      <Mark />
      <Lettering />
    </Link>
  );
}

const LINK = "block rounded-control px-1.5 py-2 text-ink-2 no-underline hover:bg-bench sm:px-3";

// Links to /demo do not prefetch on public pages: its chart code would add about 16 KB to every first visit.

/** Public header (redesign spec §11.1): sticky, at most 64 px. `ruler` is the home page's chapter ruler. */
export function SiteHeader({ demo, ruler }: { demo: boolean; ruler?: ReactNode }) {
  return (
    <header data-site-header className="sticky top-0 z-[var(--tf-z-sticky)] border-b border-rule bg-paper">
      <div className={`mx-auto flex h-[63px] items-center justify-between gap-x-2 px-4 sm:gap-x-3 md:px-8 ${ruler ? "max-w-[1360px] ruler:gap-x-10" : "max-w-6xl md:px-4"}`}>
        <Wordmark />
        {ruler}
        <nav aria-label="Main">
          <ul className="m-0 flex list-none items-center p-0 text-sm">
            <li><Link href="/docs" className={LINK}>Docs</Link></li>
            {demo && <li><Link href="/demo" prefetch={false} className={LINK}>Demo</Link></li>}
            <li className={ruler ? "max-[439px]:hidden" : ""}><a href={GITHUB} className={LINK}>GitHub</a></li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ demo }: { demo: boolean }) {
  return (
    <footer className="mt-16 bg-paper" data-testid="footer">
      <div className="mx-auto max-w-[1360px] px-4 md:px-8">
        {/* The playhead at rest at the end of a time axis. */}
        <div aria-hidden="true" className="relative h-8 border-b-2 border-ink">
          <span className="absolute bottom-0 left-0 h-3 w-0.5 bg-ink" />
          <span className="absolute -bottom-[7px] right-0 h-8 w-3 border border-ink bg-tape" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-8 py-10 text-sm text-ink-2">
          <div>
            <Wordmark />
            <p className="m-0 mt-3 max-w-sm">Self-hostable, open-source distributed tracing. V1, in development.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="m-0 flex list-none flex-wrap gap-x-7 gap-y-1 p-0 [&_a]:inline-block [&_a]:py-1.5">
              <li><Link href="/docs">Docs</Link></li>
              {demo && <li><Link href="/demo" prefetch={false}>Live demo</Link></li>}
              <li><Link href="/docs/security">Security</Link></li>
              <li><a href={GITHUB}>GitHub</a></li>
              <li><a href={LICENSE_URL}>Apache-2.0 licence</a></li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
