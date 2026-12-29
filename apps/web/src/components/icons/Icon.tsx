import type { SVGProps } from "react";

/**
 * TRACEFLOW icon set (redesign spec §6.5): original drawings on a 24 grid, 1.75 px stroke, square caps and mitred
 * 45-degree elbows (the drafting grammar). aria-hidden by default; an icon-only control must carry its own name.
 */
const P = {
  overview: "M3 20h18M5 20V13M10 20V6M15 20v-9M20 20V9",
  traces: "M3 5h11M6 10h12M9 15h7M12 20h9",
  services: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  map: "M5 6h4v4H5zM15 4h4v4h-4zM15 16h4v4h-4zM9 8l6-2M9 9l6 9",
  analytics: "M3 20h18M3 17l5-6 4 3 4-7 5 4",
  onboarding: "M4 12h10M10 6l6 6-6 6M19 4v16",
  settings: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M13 4v4M7 10v4M15 16v4",
  docs: "M5 3h10l4 4v14H5zM15 3v4h4M8 11h8M8 15h8",
  jump: "M4 12h11M11 6l6 6-6 6M20 5v14",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20",
  filter: "M3 5h18M6 11h12M10 17h4",
  refresh: "M19 12a7 7 0 1 1-2.05-4.95M19 4v4h-4",
  copy: "M8 8h11v12H8zM5 16V4h11",
  check: "M4 12l5 5L20 6",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  close: "M5 5l14 14M19 5L5 19",
  menu: "M4 7h16M4 12h16M4 17h16",
  chevron: "M9 5l7 7-7 7",
  "expand-all": "M7 4l5 5 5-5M7 15l5 5 5-5M4 12h16",
  "collapse-all": "M7 9l5-5 5 5M7 20l5-5 5 5M4 12h16",
  "zoom-in": "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20M7.5 10.5h6M10.5 7.5v6",
  "zoom-out": "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20M7.5 10.5h6",
  fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  pan: "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3",
  previous: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  error: "M12 3l9 9-9 9-9-9zM12 8v5M12 15.5v1.5",
  warning: "M12 3l10 18H2zM12 10v5M12 17v1.5",
  info: "M4 4h16v16H4zM12 11v6M12 7.5v1.5",
  break: "M3 12h5l2-4 4 8 2-4h5",
  "clock-skew": "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4l3 2M2 2l20 20",
  replay: "M5 12a7 7 0 1 0 2.05-4.95M5 4v4h4",
  "sign-out": "M14 4H5v16h9M10 12h11M17 8l4 4-4 4",
} satisfies Record<string, string>;

export type IconName = keyof typeof P;
export const ICON_NAMES = Object.keys(P) as IconName[];

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: 16 | 20 | 24 } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}
      strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}
