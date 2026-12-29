/**
 * Content Security Policy (redesign spec §18). A fresh nonce per request; Next.js reads it from the request's
 * Content-Security-Policy header and applies it to its own scripts. Any loosening needs owner approval.
 */
export type CspOptions = { nonce: string; dev: boolean; upgradeInsecure: boolean };

export function buildCsp({ nonce, dev, upgradeInsecure }: CspOptions): string {
  const n = `'nonce-${nonce}'`;
  const directives = [
    "default-src 'self'",
    // Dev only: React needs eval for debugging and the dev overlay injects styles without a nonce.
    `script-src 'self' ${n} 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    dev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' ${n}`,
    "style-src-attr 'unsafe-inline'", // server-rendered style attributes (bar positions, widths)
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`, // dev: hot-reload websocket
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (upgradeInsecure) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/** 128 random bits, base64. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/**
 * upgrade-insecure-requests only when the deployment's public URL is https AND this request arrived over https
 * (directly or via the TLS edge). On plain-http loopback (tests, local) it would rewrite same-origin assets to https and break the page.
 */
export function shouldUpgrade(publicUrl: string | undefined, requestProtocol: string, forwardedProto: string | null): boolean {
  if (!publicUrl?.startsWith("https://")) return false;
  return requestProtocol === "https:" || forwardedProto?.split(",")[0]?.trim() === "https";
}

/** The nonce proxy.ts put in the request's policy, for a script a page renders itself. */
export function nonceOf(csp: string | null): string | undefined {
  return csp?.match(/'nonce-([^']+)'/)?.[1];
}
