import Link from "next/link";
import { SystemState } from "@/components/ui/SystemState";

export default function DemoNotFound() {
  return (
    <SystemState kind="404" title="Page not found" actions={<><Link href="/demo" className="btn btn-primary">Back to the demo</Link><Link href="/">Home</Link></>}>
      <p className="m-0">This address does not match any page, or the ID has an invalid format.</p>
    </SystemState>
  );
}
