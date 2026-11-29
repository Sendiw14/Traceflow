import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TRACEFLOW", template: "%s · TRACEFLOW" },
  description: "Open-source distributed tracing and diagnostics.",
};

// Every document, including not-found, renders per request: the nonce CSP (proxy.ts) needs a fresh nonce on each
// HTML response, and a prerendered page would carry scripts without one (redesign spec §10.1).
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        {children}
      </body>
    </html>
  );
}
