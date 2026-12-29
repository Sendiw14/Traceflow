import { INDEXED, publicOrigin } from "@/lib/metadata";
import { currentProfile } from "@/lib/profile";

export const dynamic = "force-dynamic"; // one build serves every profile

/** A sitemap needs absolute URLs, so it exists only for the public demo with a configured public URL. */
export function GET() {
  const origin = publicOrigin();
  if (!origin || currentProfile() !== "public-demo") return new Response("Not found", { status: 404 });
  const urls = INDEXED.map((p) => `<url><loc>${origin}${p}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`, { headers: { "content-type": "application/xml" } });
}
