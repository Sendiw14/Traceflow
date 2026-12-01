"use server";

import { requireAccess } from "@/lib/server/guard";
import { listServices } from "@/lib/server/data";
import { recentWindow } from "@/lib/time/window";

export type JumpServices = { ok: true; names: string[] } | { ok: false; message: string; unauthorized?: boolean };

/** Service names for Jump (spec §11.2): services seen in the last 7 days, through the guarded data layer. */
export async function jumpServices(): Promise<JumpServices> {
  const access = await requireAccess("app");
  if (!access.ok) return { ok: false, message: access.code === "unauthorized" ? "Your session expired." : "Not available in this deployment.", unauthorized: access.code === "unauthorized" };
  const w = recentWindow(7 * 86400);
  const r = await listServices(w.from, w.to);
  if (!r.ok) return { ok: false, message: r.error.detail ?? r.error.title };
  return { ok: true, names: r.data.services.map((s) => s.service_name) };
}
