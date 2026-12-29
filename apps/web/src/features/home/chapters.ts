/** Chapters named in the ruler, in page order (redesign spec §11.1). No label contains "demo" (T-07). */
export const CHAPTERS = [
  { id: "problem", label: "Problem" },
  { id: "requests", label: "Five requests" },
  { id: "features", label: "Features" },
  { id: "walkthrough", label: "Walkthrough" },
  { id: "architecture", label: "Architecture" },
  { id: "run", label: "Run it" },
  { id: "open-source", label: "Open source" },
  { id: "questions", label: "Questions" },
] as const;
export type ChapterId = (typeof CHAPTERS)[number]["id"];

/** One grid edge for every chapter and the home header. */
export const WRAP = "mx-auto w-full max-w-[1360px] px-4 md:px-8";
