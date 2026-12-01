import Link from "next/link";
import { SystemState } from "@/components/ui/SystemState";

// Also the gated 404 (proxy rewrite): it must not echo the path or differ between gated paths.
export default function NotFound() {
  return (
    <SystemState as="main" kind="404" title="Page not found" actions={<><Link href="/" className="btn btn-primary">Go to the home page</Link><Link href="/docs">Read the docs</Link></>}>
      <p className="m-0">This address does not match any page. Nothing was received for it, and nothing is invented to fill the gap.</p>
    </SystemState>
  );
}
