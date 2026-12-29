import type { Metadata } from "next";
import { currentProfile, type Profile } from "@/lib/profile";

/** TRACEFLOW_PUBLIC_URL as an origin, or null. Only a bare https origin counts: no path, query, fragment or credentials. */
export function publicOrigin(value: string | undefined = process.env.TRACEFLOW_PUBLIC_URL): string | null {
  if (!value || !URL.canParse(value)) return null;
  const u = new URL(value);
  return u.protocol === "https:" && u.href === `${u.origin}/` ? u.origin : null;
}

/** The pages a search engine may list, and only under public-demo (redesign spec §17). Also the sitemap. */
export const INDEXED = ["/", "/docs", "/docs/getting-started", "/docs/instrumentation", "/docs/architecture", "/docs/deployment", "/docs/security", "/demo"] as const;
export type IndexedPath = (typeof INDEXED)[number];

const NAME = "TRACEFLOW";
export const SOCIAL_ALT = "The TRACEFLOW mark and the line “Every request has a story. See the whole picture.” beside one request drawn as a solid object: nine spans across gateway, orders and inventory, crossed by a yellow playhead at 12.0 ms.";

/** Call from `generateMetadata`: one build serves every profile, so profile and public URL are read per request. */
export function pageMetadata(path: IndexedPath, title: string, description: string, profile: Profile | null = currentProfile(), origin = publicOrigin()): Metadata {
  const full = path === "/" ? title : `${title} · ${NAME}`;
  const index = profile === "public-demo";
  return {
    title: { absolute: full },
    description,
    robots: { index, follow: index },
    // No configured URL, no absolute URLs: never a localhost address or an invented domain.
    ...(origin && {
      metadataBase: new URL(origin),
      alternates: { canonical: path },
      openGraph: { type: "website", siteName: NAME, title: full, description, url: path, images: [{ url: "/og.png", width: 1200, height: 630, alt: SOCIAL_ALT }] },
      twitter: { card: "summary_large_image", title: full, description, images: [{ url: "/og.png", alt: SOCIAL_ALT }] },
    }),
  };
}
