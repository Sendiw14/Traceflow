import Link from "next/link";
import { GITHUB, Wordmark } from "@/components/site/SiteChrome";
import { assertArea } from "@/lib/profile";

// Public demo: dynamic (profile-gated), read-only, synthetic data only. No `private` cache header required.
export const dynamic = "force-dynamic";

/**
 * Demo shell (spec §11.3): a persistent ink band with the exact banner text (T-13), then a header with a "Demo"
 * navigation. No link into the private app, its sign-in, settings or onboarding (T-22).
 */
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  assertArea("demo"); // independent of proxy.ts
  return (
    <>
      <div role="note" data-testid="demo.banner" className="sticky top-0 z-[var(--tf-z-sticky)] bg-ink px-4 py-2 text-center text-sm font-medium text-paper max-[640px]:static">
        Synthetic data — read-only demo. No real traffic.
      </div>
      <header className="border-b border-rule bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Wordmark />
          <nav aria-label="Demo" className="max-sm:-mx-1.5 max-sm:w-full">
            <ul className="m-0 flex list-none flex-wrap items-center gap-1 p-0 text-sm max-sm:gap-0">
              {([["/demo#overview", "Overview"], ["/demo#services", "Services"], ["/demo#traces", "Traces"]] as const).map(([href, label]) => (
                <li key={href}><Link href={href} className="block rounded-control px-3 py-2 max-sm:px-1.5 max-[359px]:px-1 text-ink-2 no-underline hover:bg-bench">{label}</Link></li>
              ))}
              <li aria-hidden="true" className="mx-1 h-5 border-l border-rule max-sm:hidden" />
              <li><Link href="/docs" className="block rounded-control px-3 py-2 max-sm:px-1.5 max-[359px]:px-1 text-ink-2 no-underline hover:bg-bench">Docs</Link></li>
              <li><a href={GITHUB} className="block rounded-control px-3 py-2 max-sm:px-1.5 max-[359px]:px-1 text-ink-2 no-underline hover:bg-bench">GitHub</a></li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl scroll-mt-12 px-4 py-6 md:py-8">{children}</main>
    </>
  );
}
