"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "./Doc";

/** On-page contents with a playhead at the heading you are reading (spec §11.4). Position feedback only; no motion. */
export function TocPlayhead({ toc }: { toc: TocItem[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const els = toc.map((t) => document.getElementById(t.id)).filter((e): e is HTMLElement => e !== null);
    if (!els.length) return;
    const update = () => {
      let cur = els[0]!.id;
      for (const el of els) if (el.getBoundingClientRect().top <= 120) cur = el.id;
      setCurrent(cur);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [toc]);
  return (
    <ul className="m-0 mt-2 list-none border-l border-rule p-0 text-sm">
      {toc.map((t) => {
        const on = current === t.id;
        return (
          <li key={t.id} className="relative">
            {on && <span aria-hidden="true" className="absolute -left-[3px] top-1 h-5 w-[5px] border border-ink bg-tape" />}
            <a href={`#${t.id}`} aria-current={on ? "location" : undefined} className={`block py-1 pl-4 no-underline ${on ? "font-semibold text-ink" : "text-ink-2 hover:text-ink"}`}>{t.title}</a>
          </li>
        );
      })}
    </ul>
  );
}
