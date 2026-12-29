import type { MetadataRoute } from "next";
import { publicOrigin } from "@/lib/metadata";
import { currentProfile } from "@/lib/profile";

export const dynamic = "force-dynamic"; // one build serves every profile

export default function robots(): MetadataRoute.Robots {
  if (currentProfile() !== "public-demo") return { rules: { userAgent: "*", disallow: "/" } };
  // Demo traces stay crawlable so that their noindex can be read.
  const origin = publicOrigin();
  return { rules: { userAgent: "*", allow: "/" }, ...(origin && { sitemap: `${origin}/sitemap.xml` }) };
}
