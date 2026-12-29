"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SystemState } from "@/components/ui/SystemState";

export default function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector("h1")?.focus(), []);
  return (
    <div ref={box}>
      <SystemState as="main" kind="500" title="Something broke on our side"
        actions={<><button type="button" className="btn btn-primary" onClick={reset}>Try again</button><Link href="/">Go to the home page</Link></>}>
        <p className="m-0">The page could not be rendered.{error.digest ? ` Reference: ${error.digest}.` : ""}</p>
      </SystemState>
    </div>
  );
}
