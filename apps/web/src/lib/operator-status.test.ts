import { describe, expect, it } from "vitest";
import { operatorStatus } from "./operator-status";

describe("operatorStatus (D-02)", () => {
  it("operator-prod names the signed-in numeric GitHub ID", () => {
    expect(operatorStatus("github", { githubId: "12345" })).toBe("Signed in as GitHub ID 12345. Retention changes are recorded in the audit log under this ID.");
  });
  it("local-dev says there is no sign-in and names the placeholder actor", () => {
    expect(operatorStatus("bootstrap", { githubId: "0" })).toBe('The local-dev profile has no sign-in. Retention changes are recorded in the audit log under the local-dev placeholder actor "0".');
  });
  it("never claims a sign-in without an operator", () => {
    expect(operatorStatus("github", null)).toBe("No operator is signed in.");
    expect(operatorStatus("misconfigured", null)).toBe("No operator is signed in.");
  });
});
