import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, newNonce, shouldUpgrade } from "@/lib/csp";
import { allows, areaOf, parseProfile } from "@/lib/profile";

/**
 * Runs for every document request (matcher below). Two jobs:
 * 1. Server-side profile gate (authz-matrix.md): public-demo has no /app or /login, operator-prod has no /demo,
 *    local-dev has no /login, and a missing/unknown TRACEFLOW_PROFILE gates everything. Includes Server Action POSTs.
 *    Layouts and actions re-check independently (ADR-0005). Gating stays path-specific (areaOf).
 * 2. Nonce-based Content Security Policy (redesign spec §18), also on rewritten 404s. Next.js reads the nonce
 *    from the request header and stamps its scripts; every document is dynamic (root layout) so this works.
 * It also forwards the requested path so the /app layout can build `/login?next=`.
 */
export function proxy(req: NextRequest) {
  const csp = buildCsp({
    nonce: newNonce(),
    dev: process.env.NODE_ENV === "development",
    upgradeInsecure: shouldUpgrade(process.env.TRACEFLOW_PUBLIC_URL, req.nextUrl.protocol, req.headers.get("x-forwarded-proto")),
  });
  const headers = new Headers(req.headers);
  headers.set("content-security-policy", csp);

  let res: NextResponse;
  const area = areaOf(req.nextUrl.pathname);
  if (area && !allows(parseProfile(process.env.TRACEFLOW_PROFILE), area)) {
    res = NextResponse.rewrite(new URL("/__gated_not_found", req.url), { status: 404, request: { headers } });
  } else {
    headers.set("x-tf-path", `${req.nextUrl.pathname}${req.nextUrl.search}`);
    res = NextResponse.next({ request: { headers } });
  }
  res.headers.set("content-security-policy", csp);
  return res;
}

// Every document route. Static assets and the auth API handler are skipped. Deliberately NO `missing` prefetch
// exclusion (as in the Next.js CSP guide): gating must run on every request to gated paths, prefetches included.
export const config = { matcher: ["/((?!_next/static|_next/image|api/|favicon\\.ico|icon\\.svg|apple-icon\\.png).*)"] };
