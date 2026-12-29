/** Service colour slot (redesign spec §6.1): FNV-1a 32-bit over the UTF-8 name, modulo 6. Colours repeat past six, so the name is always shown as text. */
export const SERVICE_SLOTS = 6;

export function fnv1a32(s: string): number {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(s)) {
    h ^= byte;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function serviceSlot(name: string): number {
  return fnv1a32(name) % SERVICE_SLOTS;
}

/** CSS custom property for a service's colour, e.g. `var(--tf-svc-2)`. */
export function serviceColorVar(name: string): string {
  return `var(--tf-svc-${serviceSlot(name)})`;
}
