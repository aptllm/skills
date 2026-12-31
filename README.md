# AptLLM skills

Choose one small set of instructions for the task at hand. Keep scoring in the repository's benchmark and keep the maintainer in control of review.

| Start here                                             | Give the agent                                                    | Expect back                                                                                    |
| ------------------------------------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Improve a challenge](skills/aptllm-improve/SKILL.md)  | A challenge or checkout, an agreed revision and a finite budget   | A local diff with paired measurements, or the failed hypothesis and evidence                   |
| [Create a challenge](skills/aptllm-create/SKILL.md)    | An existing command, real caller, test and performance goal       | A proposed manifest, passing control, two rejected shortcuts and a preview of optional sharing |
| [Reproduce a result](skills/aptllm-reproduce/SKILL.md) | The exact claim, commits, tolerance, environment and budget       | A private explanation of a match, disagreement or inconclusive result                          |
| [Compare solvers](skills/aptllm-solver/SKILL.md)       | Two compatible methods, one benchmark, a machine and equal limits | Confirmed quality, search cost and a review of unsuccessful experiments                        |

## Use one skill

1. Obtain a reviewed copy at a specific Git commit. Record `git rev-parse HEAD` and the release in [VERSION](VERSION). Read the selected `SKILL.md` before granting access to code or tools.
2. Copy just that skill's directory, including `SKILL.md`, into your client's configured skills directory. Keep the directory name. Reload the client's skills and select the name in the table. Clients that support explicit invocations can use `$aptllm-improve` with the repository, challenge and budget. Otherwise provide the selected instructions as context. No global installer is required.
3. Work in a disposable checkout without credentials. Review commands and data before execution. A skill grants no permissions. Require separate approval before using paid compute, connecting a repository, sending data, publishing results or changing access. Remove the copied directory to uninstall. Review changes and pin a new commit before updating.

Without a skills client, read the instructions directly. Run `aptllm --challenge NAME guide` in the checkout for the project's rules. Use `aptllm setup --help` for a new challenge.

## Compatibility

- Use Git, Node.js 24+ and a trusted [AptLLM CLI](https://github.com/aptllm/aptllm-cli) v0.12.0 or later. Check each command's help before using optional flags. If automatic fingerprint checks are unavailable, compare the full output of `aptllm --challenge NAME check` immediately before each measurement.
- The evaluator may require additional runtimes, tests, datasets and hardware. Check those against the repository at the selected revision. Use the project's own correctness and confirmation criteria.
- A solver comparison needs a compatible reviewed runner or two external proposal loops. Use the CLI for measurement if the runner cannot prove it enforces the complete manifest. Keep automated drafts disabled for unverified runners.

The skill files are plain text. They install no dependencies, execute no hooks and collect no telemetry. Repository programs and optional hosted workflows have their own behavior. Review those separately.

## Check a revision

Pull requests check the skill metadata and contribution exercise against a pinned CLI v0.12.0. The solver integration is an additional local check that needs a separately reviewed Runner checkout.

Run `node --test tests/skills.test.mjs` for content and version checks. To also test the real CLI in a temporary Git repository, set `APTLLM_CLI_FILE` to the absolute path of a trusted unpacked `bin/aptllm.mjs` and run the same command. The integration test covers preview, explicit rejections, local invitation, paired measurement, an invalid candidate and changed benchmark inputs. It needs no account or network. Keep test data out of production.

Releases version all four directories together. Update `VERSION`, the four metadata versions and the compatibility notes together. Check both the minimum CLI and the current candidate before tagging a revision.

The optional solver test additionally accepts `APTLLM_RUNNER_DIR` pointing at a reviewed full local Runner checkout with `compare.js`, `solvers/sweep` and the historical compression revision `57c287b43420e4cc6d857503f760f0f6a721efac`. Use Bun 1.4.4 on macOS or Linux with Git. With both test variables set, it verifies the original fingerprint, a local baseline, a separate confirmation and the outcome of two seven-evaluation CPU searches under equal twenty-second limits. This is a compatibility check, with no claim of independent reproduction.
