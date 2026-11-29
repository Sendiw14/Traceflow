import { describe, expect, it } from "vitest";
import { fnv1a32, serviceColorVar, serviceSlot } from "./service-color";

describe("service colour slots (spec §6.1, AC-12)", () => {
  it("matches the FNV-1a 32-bit reference values", () => {
    expect(fnv1a32("")).toBe(0x811c9dc5);
    expect(fnv1a32("a")).toBe(0xe40c292c);
    expect(fnv1a32("foobar")).toBe(0xbf9cf968);
  });
  it("assigns the demo services the slots in the spec", () => {
    expect(serviceSlot("orders")).toBe(2);
    expect(serviceSlot("gateway")).toBe(3);
    expect(serviceSlot("inventory")).toBe(5);
  });
  it("hashes UTF-8 bytes, so non-Latin names are stable", () => {
    expect(serviceSlot("注文")).toBe(fnv1a32("注文") % 6);
    expect(serviceSlot("注文")).toBe(serviceSlot("注文"));
  });
  it("returns a token reference, never a raw colour", () => {
    expect(serviceColorVar("orders")).toBe("var(--tf-svc-2)");
  });
});
