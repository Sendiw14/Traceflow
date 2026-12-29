"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";

/** Under 768 px the filter form sits behind a button that says how many filters are active (redesign spec §12.8). Always open on wider screens and without JavaScript. */
export function FilterDisclosure({ active, children }: { active: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn mb-3 md:hidden noscript:hidden" aria-expanded={open} aria-controls="trace-filters" onClick={() => setOpen(!open)} data-testid="traces.filters.toggle">
        Filters ({active} active)<Icon name="chevron" size={16} style={{ transform: open ? "rotate(-90deg)" : "rotate(90deg)" }} />
      </button>
      <div id="trace-filters" className={open ? "" : "max-md:hidden noscript:block"}>{children}</div>
    </>
  );
}
