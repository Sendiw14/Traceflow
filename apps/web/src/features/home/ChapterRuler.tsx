"use client";

import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "./chapters";
import { HEADER } from "./use-stage";

/**
 * "The page is a trace" (redesign spec §11.1, MO-08): chapter links over a track whose segments are proportional to
 * each chapter's real scroll length, with the playhead at the reading position. Below 1180 px, where eight labels do
 * not fit beside the other links, a progress line and a "Sections" list take over.
 */
export function ChapterRuler() {
  const root = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const nav = root.current!, track = nav.querySelector<HTMLElement>("[data-track]")!, head = nav.querySelector<HTMLElement>("[data-head]")!, line = nav.querySelector<HTMLElement>("[data-line]")!;
    const ends = [...nav.querySelectorAll<HTMLElement>("[data-tick]")];
    let frame = 0, tops: { id: string; top: number }[] = [], full = 1;
    const read = () => {
      frame = 0;
      const max = Math.max(1, full - window.innerHeight), y = Math.min(max, Math.max(0, window.scrollY)), at = y / max;
      const here = y + HEADER + at * (window.innerHeight - HEADER); // the reading line ends exactly at the end of the page
      head.style.transform = `translateX(${(here / full) * track.clientWidth}px)`;
      line.style.transform = `scaleX(${at})`;
      setCurrent(tops.filter((t) => t.top <= here + 24).at(-1)?.id ?? null);
    };
    const measure = () => {
      full = document.documentElement.scrollHeight;
      tops = CHAPTERS.flatMap((c) => { const el = document.getElementById(c.id); return el ? [{ id: c.id, top: el.getBoundingClientRect().top + window.scrollY }] : []; });
      ends.forEach((el, i) => { el.style.transform = `translateX(${((tops[i]?.top ?? 0) / full) * track.clientWidth}px)`; });
      read();
    };
    const queue = () => { frame ||= requestAnimationFrame(read); };
    const size = new ResizeObserver(measure); // content height and track width
    size.observe(document.body);
    size.observe(track);
    window.addEventListener("scroll", queue, { passive: true });
    return () => { size.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", queue); };
  }, []);

  const close = () => { if (menu.current) menu.current.open = false; };
  const links = (className: string) => CHAPTERS.map((c) => (
    <li key={c.id}><a href={`#${c.id}`} aria-current={current === c.id ? "location" : undefined} className={`block whitespace-nowrap no-underline ${current === c.id ? "font-bold text-ink" : "text-ink-2 hover:text-ink"} ${className}`}>{c.label}</a></li>
  ));
  return (
    <nav ref={root} aria-label="Chapters" className="max-ruler:mr-auto ruler:flex-1" data-testid="home.ruler">
      <div className="hidden ruler:block">
        <ul className="m-0 flex list-none justify-between gap-x-1 p-0 text-sm">{links("px-1 py-1.5")}</ul>
        <div data-track aria-hidden="true" className="relative h-2.5 border-b-2 border-ink">
          {CHAPTERS.map((c) => <span key={c.id} data-tick className="absolute bottom-0 left-0 h-2 w-px bg-ink" />)}
          <span data-head className="absolute -bottom-[3px] -left-[4px] h-3 w-2 border border-ink bg-tape" />
        </div>
      </div>
      <details ref={menu} className="ruler:hidden" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) close(); }} onKeyDown={(e) => { if (e.key === "Escape" && menu.current?.open) { close(); menu.current.querySelector("summary")?.focus(); } }}
        onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}>
        <summary className="btn list-none max-sm:px-2.5 [&::-webkit-details-marker]:hidden" data-testid="home.ruler.sections">Sections</summary>
        <ul className="absolute inset-x-0 top-full m-0 grid list-none grid-cols-2 border-b-2 border-ink bg-paper px-4 py-2 md:grid-cols-4 md:px-8">{links("py-2.5")}</ul>
      </details>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-[-3px] h-[3px] overflow-hidden ruler:hidden"><span data-line className="tf-mark block h-full origin-left bg-ink" style={{ transform: "scaleX(0)" }} /></span>
    </nav>
  );
}
