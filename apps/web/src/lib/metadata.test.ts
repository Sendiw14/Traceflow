import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { GET as sitemap } from "@/app/sitemap.xml/route";
import { INDEXED, pageMetadata, publicOrigin } from "./metadata";

const ORIGIN = "https://traceflow.example";
const env = (profile: string | undefined, url?: string) => { vi.stubEnv("TRACEFLOW_PROFILE", profile); vi.stubEnv("TRACEFLOW_PUBLIC_URL", url); };
afterEach(() => vi.unstubAllEnvs());

describe("publicOrigin", () => {
  it("accepts a bare https origin only", () => {
    expect(publicOrigin(ORIGIN)).toBe(ORIGIN);
    expect(publicOrigin(`${ORIGIN}/`)).toBe(ORIGIN);
    for (const bad of [undefined, "", "traceflow.example", "http://traceflow.example", "https://", `${ORIGIN}/app`, `${ORIGIN}/?a=1`, `${ORIGIN}/#x`, "https://u:p@traceflow.example", "javascript:alert(1)"]) expect(publicOrigin(bad), String(bad)).toBeNull();
  });
});

describe("page metadata, robots and sitemap by profile", () => {
  it.each(["local-dev", "operator-prod", "bogus", undefined])("%s is never indexed, even with a public URL", async (profile) => {
    env(profile, ORIGIN);
    for (const p of INDEXED) expect(pageMetadata(p, "T", "D").robots).toEqual({ index: false, follow: false });
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    expect(sitemap().status).toBe(404);
  });

  it("public-demo with a public URL gets canonical, social image, robots and sitemap", async () => {
    env("public-demo", ORIGIN);
    const m = pageMetadata("/docs", "Documentation", "D");
    expect(m).toMatchObject({ robots: { index: true, follow: true }, alternates: { canonical: "/docs" }, title: { absolute: "Documentation · TRACEFLOW" }, twitter: { card: "summary_large_image" } });
    expect(String(m.metadataBase)).toBe(`${ORIGIN}/`);
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: `${ORIGIN}/sitemap.xml` });
    const xml = await sitemap().text();
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((x) => x[1])).toEqual(INDEXED.map((p) => ORIGIN + p));
    expect(xml).not.toContain("/demo/traces");
  });

  it("no usable public URL means no absolute URL anywhere", () => {
    for (const url of [undefined, "http://127.0.0.1:3000"]) {
      env("public-demo", url);
      const m = pageMetadata("/", "Home", "D");
      expect(m.robots).toEqual({ index: true, follow: true });
      for (const k of ["metadataBase", "alternates", "openGraph", "twitter"]) expect(m).not.toHaveProperty(k);
      expect(robots()).not.toHaveProperty("sitemap");
      expect(sitemap().status).toBe(404);
    }
  });
});
