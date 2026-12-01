import { notFound, redirect } from "next/navigation";
import { SignInButton } from "@/components/SignInButton";
import { currentAuthMode } from "@/lib/auth/server";
import { safeNext } from "@/lib/login";
import { assertArea } from "@/lib/profile";
import { first, type SearchParams } from "@/lib/query/params";
import { safeOperator } from "@/lib/server/guard";
import { Wordmark } from "@/components/site/SiteChrome";
import { DEMO_TRACES } from "@/content/demo-traces";
import { demoSpans } from "@/features/solid-time/demo";
import { layout, project } from "@/features/solid-time/geometry";
import { TurnFigure } from "@/features/solid-time/TurnFigure";

const FLAT = (() => { const L = layout(demoSpans(DEMO_TRACES.parallel)); return project(L, 1, { width: 480, height: 300 }); })();

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

/** /login exists only under operator-prod (proxy + this check); elsewhere it is a 404. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  assertArea("login");
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const mode = currentAuthMode();
  if (mode.kind === "none" || mode.kind === "bootstrap") notFound();

  const configured = mode.kind === "github";
  if (configured && (await safeOperator())) redirect(next); // already signed in

  const error = first(sp.error);
  const signedOut = first(sp.signedout) === "1";
  const expired = first(sp.reason) === "expired";
  return (
    <main id="main" tabIndex={-1} className="mx-auto grid min-h-dvh max-w-6xl items-center gap-12 px-4 py-12 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]" data-testid="login">
      <div>
      <div className="mb-10"><Wordmark /></div>
      <h1 className="m-0 text-[clamp(2rem,4vw,3rem)] font-bold leading-tight [font-stretch:115%]">Sign in</h1>
      <div className="mt-4 space-y-3" aria-live="polite">
        {signedOut && <p className="m-0 border-l-4 border-ink bg-bench px-3 py-2 text-sm" data-testid="login.signed-out">You have signed out.</p>}
        {expired && <p className="m-0 border-l-4 border-ink bg-bench px-3 py-2 text-sm" data-testid="login.expired">{next !== "/app" ? <>Your session expired. Sign in to continue to <span className="mono">{next}</span>.</> : "Your session expired. Sign in to continue."}</p>}
        {error === "denied" && <p role="alert" className="m-0 border-l-4 border-fault bg-fault-wash px-3 py-2 text-sm text-fault" data-testid="login.denied">This GitHub account is not allowed on this deployment.</p>}
        {error && error !== "denied" && <p role="alert" className="m-0 border-l-4 border-fault bg-fault-wash px-3 py-2 text-sm text-fault" data-testid="login.error">Sign-in did not complete. Try again.</p>}
      </div>
      {configured ? (
        <div className="mt-6">
          {!signedOut && !expired && !error && next !== "/app" && <p className="mb-3 text-sm text-ink-2">Sign in to continue to <span className="mono">{next}</span>.</p>}
          <SignInButton next={next} />
          <p className="mt-4 text-sm text-ink-3">Access is limited to allow-listed GitHub accounts.</p>
        </div>
      ) : (
        <p className="mt-6 border-l-4 border-edge bg-bench p-4 text-sm" data-testid="login.not-configured">Sign-in is not configured on this deployment.</p>
      )}
      </div>
      <div className="max-lg:hidden" aria-hidden="true">
        <TurnFigure p={FLAT} treatment="studio" width={480} height={340} timeMs={0} labels title="" />
      </div>
    </main>
  );
}
