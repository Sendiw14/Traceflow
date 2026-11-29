import { LOCAL_DEV_ACTOR, type AuthMode } from "@/lib/auth/config";
import type { Operator } from "@/lib/auth/server";

/** Settings "Operator" line, derived from the server session and profile (redesign D-02). Matches the actor that actions.ts sends. */
export function operatorStatus(mode: AuthMode["kind"], operator: Pick<Operator, "githubId"> | null): string {
  if (mode === "github" && operator) return `Signed in as GitHub ID ${operator.githubId}. Retention changes are recorded in the audit log under this ID.`;
  if (mode === "bootstrap") return `The local-dev profile has no sign-in. Retention changes are recorded in the audit log under the local-dev placeholder actor "${LOCAL_DEV_ACTOR}".`;
  return "No operator is signed in.";
}
