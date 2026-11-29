"use client";
import { useSyncExternalStore } from "react";

/** matchMedia as state; `server` is the value used for the server render and the first client render. */
export function useMedia(query: string, server = false): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(query).matches,
    () => server,
  );
}
