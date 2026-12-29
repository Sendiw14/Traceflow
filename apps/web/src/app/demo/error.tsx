"use client";

import Link from "next/link";
import { SystemState } from "@/components/ui/SystemState";

export default function DemoError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <SystemState kind="500" title="Something broke on our side"
      actions={<><button type="button" className="btn btn-primary" onClick={reset}>Try again</button><Link href="/demo">Back to the demo</Link></>}>
      <p className="m-0">The demo page could not be rendered.{error.digest ? ` Reference: ${error.digest}.` : ""}</p>
    </SystemState>
  );
}
