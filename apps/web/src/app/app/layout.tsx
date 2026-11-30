import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { RAIL_COOKIE } from "@/lib/shell-prefs";
import { SignOutButton } from "@/components/SignOutButton";
import { currentAuthMode } from "@/lib/auth/server";
import { loginUrl, safeNext } from "@/lib/login";
import { assertArea } from "@/lib/profile";
import { safeOperator } from "@/lib/server/guard";

// Private segment: never prerender or share-cache (spec §7, §11).
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  assertArea("app"); // first: independent of proxy.ts
  const mode = currentAuthMode();
  // operator-prod (github, or misconfigured → fail closed): no operator, no shell. local-dev bootstrap needs no sign-in UI.
  const operator = mode.kind === "github" || mode.kind === "misconfigured" ? await safeOperator() : null;
  if ((mode.kind === "github" || mode.kind === "misconfigured") && !operator) {
    redirect(loginUrl(safeNext((await headers()).get("x-tf-path") ?? "/app")));
  }
  const foot = mode.kind === "github" && operator ? (
    <div data-testid="shell.operator">
      <p className="m-0 mb-2 text-ink-3">Signed in as GitHub ID <span className="mono">{operator.githubId}</span></p>
      <SignOutButton />
    </div>
  ) : <p className="m-0 text-ink-3" data-testid="shell.operator">This profile (local-dev) has no sign-in.</p>;
  const collapsed = (await cookies()).get(RAIL_COOKIE)?.value === "collapsed";
  return <AppShell initialCollapsed={collapsed} foot={foot}>{children}</AppShell>;
}
