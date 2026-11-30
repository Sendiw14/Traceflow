import Link from "next/link";
import { SystemState } from "@/components/ui/SystemState";

export default function AppNotFound() {
  return (
    <SystemState kind="404" title="Page not found" actions={<><Link href="/app" className="btn btn-primary">Go to the overview</Link><Link href="/app/traces">Trace list</Link><Link href="/">Home</Link></>}>
      <p className="m-0">This address does not match any page, or the ID has an invalid format. A trace ID is 32 hexadecimal characters.</p>
    </SystemState>
  );
}
