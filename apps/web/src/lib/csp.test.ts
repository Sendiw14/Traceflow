import { describe, expect, it } from "vitest";
import { buildCsp, newNonce, nonceOf, shouldUpgrade } from "./csp";

const dir = (csp: string, name: string) => csp.split("; ").find((d) => d === name || d.startsWith(`${name} `));

describe("buildCsp (redesign spec §18)", () => {
  const prod = buildCsp({ nonce: "abc", dev: false, upgradeInsecure: false });

  it("production policy matches the spec exactly", () => {
    expect(prod).toBe([
      "default-src 'self'",
      "script-src 'self' 'nonce-abc' 'strict-dynamic'",
      "style-src 'self' 'nonce-abc'",
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "));
  });

  it("gives the nonce back to a page", () => {
    expect(nonceOf(prod)).toBe("abc");
    expect(nonceOf(null)).toBeUndefined();
  });

  it("never allows eval or inline scripts in production", () => {
    expect(dir(prod, "script-src")).not.toMatch(/unsafe-(eval|inline)/);
    expect(dir(prod, "style-src")).not.toContain("unsafe-inline");
  });

  it("dev allowances stay out of production", () => {
    const dev = buildCsp({ nonce: "abc", dev: true, upgradeInsecure: false });
    expect(dir(dev, "script-src")).toContain("'unsafe-eval'");
    expect(dir(dev, "connect-src")).toBe("connect-src 'self' ws:");
  });

  it("adds upgrade-insecure-requests only on request", () => {
    expect(prod).not.toContain("upgrade-insecure-requests");
    expect(buildCsp({ nonce: "abc", dev: false, upgradeInsecure: true })).toMatch(/; upgrade-insecure-requests$/);
  });
});

describe("shouldUpgrade", () => {
  it("needs an https public URL and an https request", () => {
    expect(shouldUpgrade("https://t.example", "https:", null)).toBe(true);
    expect(shouldUpgrade("https://t.example", "http:", "https")).toBe(true);
    expect(shouldUpgrade("https://t.example", "http:", null)).toBe(false); // loopback http (tests)
    expect(shouldUpgrade("http://t.example", "https:", "https")).toBe(false);
    expect(shouldUpgrade(undefined, "https:", "https")).toBe(false);
  });
});

describe("newNonce", () => {
  it("is 128-bit base64 and differs per call", () => {
    const a = newNonce(), b = newNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(a).not.toBe(b);
  });
});
