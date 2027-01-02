# Changes

## 0.2.1

- Check development and confirmation inputs during setup. Choose one dry run from the local guide and verify its measurement and validation budget.
- Check a selected edit and reproduce its review with a compatible CLI. Keep confirmation in a single run and distinguish matching measurements from an accepted change.
- Match required checks to the manifest and inspect individual pairs before recommending an edit. Stop on omitted tests, contradictory summaries and missing evidence.

## 0.2.0

- Preview the exact repeat count and replay the reviewed comparison with CLI v0.14. Verify the separate confirmation fingerprint before checking a chosen edit. For a historical replay with two evaluators, match both fingerprints and report the scores separately.
- Test each editable path against a compatible wrong implementation through the real caller. Preview workflow reconciliation separately from local contributions. Check a stable accepted score after the merge.
- Keep explicit manual checks for CLI v0.12 and v0.13. Exercise the documented v0.14 commands on a temporary Git repository, including refusal of a changed edit or confirmation input.

## 0.1.0

Initial review candidate. Requires the AptLLM CLI v0.12.0 command set and Node.js 24 or later.

- `aptllm-improve` prepares a measured local diff or records a failed idea.
- `aptllm-create` starts from a project command, tests correctness with two negative controls and previews optional contribution files.
- `aptllm-reproduce` checks evidence without changing the candidate or claiming independence for a self-check.
- `aptllm-solver` compares two methods under one budget and separates development results from confirmation.

The solver comparison example needs a trusted checkout with `compare.js` and `solvers/sweep`. All four instructions work without access to hosted workspace credentials. Running a project evaluator requires trust in that project's code.
