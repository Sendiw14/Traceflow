import type { Metadata } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import "./globals.css";

// Self-hosted, OFL-1.1 (src/assets/fonts: OFL texts and SHA256SUMS). No runtime package, no CDN (redesign spec §6.2).
const archivo = localFont({
  src: "../assets/fonts/archivo-latin-wdth-normal.woff2",
  variable: "--tf-font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  adjustFontFallback: false, // measured fallback faces are in globals.css
});
const mono = localFont({
  src: "../assets/fonts/atkinson-hyperlegible-mono-latin-wght-normal.woff2",
  variable: "--tf-font-atkinson-mono",
  weight: "200 800",
  display: "swap",
  preload: false, // IDs and code only; not needed for any first view's largest text
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "TRACEFLOW", template: "%s · TRACEFLOW" },
  description: "Open-source distributed tracing and diagnostics.",
  robots: { index: false, follow: false }, // pages that may be indexed say so themselves (lib/metadata.ts)
};

// Every document, including not-found, renders per request: the nonce CSP (proxy.ts) needs a fresh nonce on each
// HTML response, and a prerendered page would carry scripts without one (redesign spec §10.1).
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
