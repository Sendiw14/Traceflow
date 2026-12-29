import { headers } from "next/headers";
import { GITHUB, LICENSE_URL, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ChapterRuler } from "@/features/home/ChapterRuler";
import { Architecture, FinalCall, OpenSource, Questions, RunIt } from "@/features/home/Closing";
import { Features } from "@/features/home/Features";
import { Hero } from "@/features/home/Hero";
import { Problem } from "@/features/home/Problem";
import { Requests } from "@/features/home/Requests";
import { Walkthrough } from "@/features/home/Walkthrough";
import { pageMetadata } from "@/lib/metadata";
import { nonceOf } from "@/lib/csp";
import { allows, currentProfile } from "@/lib/profile";

export const dynamic = "force-dynamic"; // links depend on TRACEFLOW_PROFILE, read at request time
const DESCRIPTION = "Open-source, self-hosted distributed tracing. Follow one request across your services and find where latency and errors start.";
export const generateMetadata = () => pageMetadata("/", "TRACEFLOW — every request has a story", DESCRIPTION);

// Structured data: only facts the repository itself proves (redesign spec §17).
const SOURCE_CODE = JSON.stringify({
  "@context": "https://schema.org", "@type": "SoftwareSourceCode", name: "TRACEFLOW", description: DESCRIPTION,
  codeRepository: GITHUB, license: LICENSE_URL, programmingLanguage: ["Go", "TypeScript"],
});

export default async function Home() {
  const nonce = nonceOf((await headers()).get("content-security-policy"));
  const demo = allows(currentProfile(), "demo");
  return (
    <>
      <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: SOURCE_CODE }} />
      <SiteHeader demo={demo} ruler={<ChapterRuler />} />
      <main id="main" tabIndex={-1} data-testid="home">
        <Hero demo={demo} />
        <Problem />
        <Requests demo={demo} />
        <Features />
        <Walkthrough />
        <Architecture />
        <RunIt />
        <OpenSource />
        <Questions />
        <FinalCall demo={demo} />
      </main>
      <SiteFooter demo={demo} />
    </>
  );
}
