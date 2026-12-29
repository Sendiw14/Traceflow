"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { jumpServices, type JumpServices } from "@/app/app/jump-actions";
import { Icon } from "@/components/icons/Icon";
import { loginUrl } from "@/lib/login";
import { isTraceId } from "@/lib/query/params";
import { NAV } from "./AppNav";

type Option = { id: string; label: string; hint: string; href: string };

/**
 * Jump (spec §11.2): a modal dialog with an ARIA combobox. Offers only what exists: the seven app routes, services
 * (loaded when it opens, through the guarded data layer) and "Open trace …" for a 32-hex ID. Searches no spans.
 */
export function Jump() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [svc, setSvc] = useState<JumpServices | "loading" | null>(null);
  const listId = useId();

  const show = () => { opener.current = document.activeElement as HTMLElement | null; setOpen(true); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); show(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); setQ(""); setActive(0); input.current?.focus(); setSvc("loading"); jumpServices().then((r) => {
      if (!r.ok && r.unauthorized) { window.location.assign(loginUrl(window.location.pathname, "expired")); return; }
      setSvc(r);
    }); }
    if (!open && d.open) { d.close(); opener.current?.focus(); }
  }, [open]);

  const options = useMemo<Option[]>(() => {
    const t = q.trim().toLowerCase();
    const out: Option[] = [];
    if (isTraceId(t)) out.push({ id: "trace", label: `Open trace ${t}`, hint: "Trace", href: `/app/traces/${t}` });
    for (const n of NAV) if (!t || n.label.toLowerCase().includes(t)) out.push({ id: `r-${n.href}`, label: n.label, hint: "Page", href: n.href });
    if (svc && svc !== "loading" && svc.ok) for (const s of svc.names) if (!t || s.toLowerCase().includes(t)) out.push({ id: `s-${s}`, label: s, hint: "Service", href: `/app/services/${encodeURIComponent(s)}` });
    return out;
  }, [q, svc]);
  const cur = Math.min(active, Math.max(0, options.length - 1));
  const go = (o: Option | undefined) => { if (!o) return; setOpen(false); router.push(o.href); };

  return (
    <>
      <button type="button" className="btn" onClick={show} aria-keyshortcuts="Control+K Meta+K" data-testid="shell.jump">
        <Icon name="jump" size={16} />Jump<kbd className="ml-1 rounded-bar border border-rule px-1 text-xs text-ink-3 max-md:hidden">Ctrl K</kbd>
      </button>
      <dialog ref={dialog} aria-labelledby={`${listId}-h`} onCancel={(e) => { e.preventDefault(); setOpen(false); }} onClose={() => setOpen(false)}
        className="m-auto mt-[12vh] w-[min(560px,calc(100vw-32px))] rounded-overlay border border-rule bg-paper p-0 shadow-[var(--tf-shadow-overlay)] backdrop:bg-ink/30" data-testid="shell.jump-dialog">
        <div className="p-4">
          <h2 id={`${listId}-h`} className="m-0 mb-2 text-base font-semibold">Jump to</h2>
          <label htmlFor={`${listId}-in`} className="sr-only">Page, service or trace ID</label>
          <input id={`${listId}-in`} ref={input} className="field w-full" role="combobox" aria-expanded={options.length > 0} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={options[cur] ? `${listId}-${cur}` : undefined} placeholder="Page, service or 32-character trace ID" value={q} autoComplete="off" spellCheck={false}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
              else if (e.key === "Home") { e.preventDefault(); setActive(0); }
              else if (e.key === "End") { e.preventDefault(); setActive(options.length - 1); }
              else if (e.key === "Enter") { e.preventDefault(); go(options[cur]); }
            }} />
          <ul id={listId} role="listbox" aria-label="Jump targets" className="m-0 mt-2 max-h-[50vh] list-none overflow-y-auto p-0">
            {options.map((o, i) => (
              <li key={o.id} id={`${listId}-${i}`} role="option" aria-selected={i === cur} onMouseDown={(e) => e.preventDefault()} onClick={() => go(o)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 ${i === cur ? "bg-wash outline outline-2 -outline-offset-2 outline-ink" : ""}`}>
                <span className="min-w-0 truncate"><bdi>{o.label}</bdi></span><span className="shrink-0 text-xs text-ink-3">{o.hint}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-2 text-sm text-ink-3" role="status">
            {svc === "loading" ? "Loading services…" : svc && !svc.ok ? `Services unavailable: ${svc.message}` : options.length === 0 ? "No page, service or trace matches." : ""}
          </p>
        </div>
      </dialog>
    </>
  );
}
