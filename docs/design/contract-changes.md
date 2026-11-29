# Contract changes log (Solid Time redesign)

**Rule (redesign spec §3.3):** never delete, skip or loosen a test assertion to get green. When a contract legitimately changes, change the test and the code in one commit and add a row here with the old assertion, the new one and the reason. The owner approves this file at each gate.
**Baseline:** [`contract-inventory.md`](contract-inventory.md) at `d5b3b7c`.

| ID | Milestone | Commit | Test file and test | Old assertion | New assertion | Reason | Owner approval |
|---|---|---|---|---|---|---|---|

No changes yet (R0 changes no test assertion).

## Known upcoming changes (from the spec, not yet made)

| Trap / defect | Expected change |
|---|---|
| T-11 | `profiles.spec.ts` compares gated 404 bodies after stripping only CSP nonce values (R1b) |
| D-01 | `docs.spec.ts` phrases such as "Not built yet" and the ban on naming `compose.production.yaml` on `/docs/deployment` change with the corrected status copy (R1a) |
| D-12 | Trace list and summary status wording ("OK", "complete") changes to "No error spans" / "No gaps detected" (R1a) |
