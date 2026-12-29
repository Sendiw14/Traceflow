"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Lettering, Mark } from "@/components/brand/Mark";
import { Icon } from "@/components/icons/Icon";
import { AppNav, isCurrent, NAV } from "./AppNav";
import { Jump } from "./Jump";
import { RAIL_COOKIE } from "@/lib/shell-prefs";

/**
 * App shell (spec §11.2). 1024 px and up: a left rail (232 px, collapsible to 64 px; the choice is a first-party
 * preference cookie the server layout reads, so nothing jumps on load). 768 to 1023 px: top bar + drawer. Under 768 px:
 * one row with mark, page name and menu. Only one navigation named "Primary" is exposed at a time.
 */
export function AppShell({ initialCollapsed, foot, children }: { initialCollapsed: boolean; foot: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawer, setDrawer] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const page = NAV.find((n) => isCurrent(path, n))?.label ?? "TRACEFLOW";
  // Data pages carry id="results" on their main data region (D-13: few tab stops before the first data control).
  const dataPage = ["/app", "/app/traces", "/app/services", "/app/map", "/app/analytics"].includes(path) || path.startsWith("/app/services/");

  const toggleRail = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${RAIL_COOKIE}=${next ? "collapsed" : "open"}; path=/app; max-age=31536000; samesite=lax`;
  };
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (drawer && !d.open) d.showModal();
    if (!drawer && d.open) { d.close(); menuBtn.current?.focus(); }
  }, [drawer]);

  return (
    <>
    {dataPage && <a className="skip-link" href="#results">Skip to results</a>}
    <div className={`min-h-dvh lg:grid ${collapsed ? "lg:grid-cols-[64px_minmax(0,1fr)]" : "lg:grid-cols-[232px_minmax(0,1fr)]"}`}>
      <aside className="sticky top-0 flex h-dvh flex-col border-r border-rule bg-paper p-3 max-lg:hidden" data-testid="shell.rail">
        <Link href="/" className={`mb-6 flex items-center gap-2 px-2 py-1 text-ink no-underline ${collapsed ? "justify-center px-0" : ""}`}>
          <Mark size={24} />{!collapsed && <Lettering className="h-[17px]" />}<span className="sr-only">traceflow</span>
        </Link>
        <nav aria-label="Primary"><AppNav collapsed={collapsed} /></nav>
        <div className="mt-auto space-y-3 border-t border-rule pt-3 text-sm">
          {!collapsed && foot}
          <button type="button" className="btn w-full" onClick={toggleRail} aria-pressed={collapsed} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>
            <Icon name={collapsed ? "next" : "previous"} size={16} />{!collapsed && "Collapse"}
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-[var(--tf-z-sticky)] flex items-center gap-3 border-b border-rule bg-paper px-4 py-2 max-[640px]:static lg:px-8">
          <button ref={menuBtn} type="button" className="btn lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu" aria-haspopup="dialog"><Icon name="menu" size={20} /></button>
          <Link href="/" className="flex items-center no-underline md:hidden" aria-label="traceflow home"><Mark size={22} /></Link>
          <span className="min-w-0 truncate font-semibold md:hidden">{page}</span>
          <span className="ml-auto" />
          <Jump />
        </header>
        <main id="main" tabIndex={-1} className="min-w-0 px-4 py-6 lg:px-8">{children}</main>
      </div>
      <dialog ref={dlg} aria-label="Menu" onCancel={(e) => { e.preventDefault(); setDrawer(false); }} onClose={() => setDrawer(false)}
        className="m-0 h-dvh max-h-none w-[min(288px,85vw)] border-r border-rule bg-paper p-4 shadow-[var(--tf-shadow-overlay)] backdrop:bg-ink/30">
        {drawer && (
          <>
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2"><Mark size={22} /><Lettering className="h-[17px]" /><span className="sr-only">traceflow</span></span>
              <button type="button" className="btn" onClick={() => setDrawer(false)}><Icon name="close" size={16} />Close</button>
            </div>
            <nav aria-label="Primary"><AppNav onNavigate={() => setDrawer(false)} /></nav>
            <div className="mt-6 border-t border-rule pt-3 text-sm">{foot}</div>
          </>
        )}
      </dialog>
    </div>
    </>
  );
}
