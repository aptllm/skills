# Changes

## 0.1.0

Initial review candidate. Requires the AptLLM CLI v0.12.0 command set and Node.js 24 or later.

- `aptllm-improve` prepares a measured local diff or records a failed idea.
- `aptllm-create` starts from a project command, tests correctness with two negative controls and previews optional contribution files.
- `aptllm-reproduce` checks evidence without changing the candidate or claiming independence for a self-check.
- `aptllm-solver` compares two methods under one budget and separates development results from confirmation.

The solver comparison example needs a trusted checkout with `compare.js` and `solvers/sweep`. All four instructions work without access to hosted workspace credentials. Running a project evaluator requires trust in that project's code.
