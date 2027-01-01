import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFileSync(join(root, file), "utf8");
const version = read("VERSION").trim();

test("the portable entry points have bounded outcomes, authorities and stop conditions", () => {
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert(read("CHANGELOG.md").includes("## " + version));
  for (const [job, guards] of Object.entries({
    improve: [
      "compare --base HEAD",
      "production caller",
      "confirmation",
      "guard",
      "failed hypothesis",
      "aptllm review --help",
      "previews.review",
      "maxValidations",
      "reproduce.command",
      "secondary",
      "regression",
      "guard-score",
    ],
    create: [
      "--manifest-only --dry-run",
      "--holdout",
      "--confirm-guard",
      "--invite-only --dry-run",
      "--reject WRONG --reject SHORTCUT",
      "--reject-for",
      "--status guard",
      "distinct bytes",
      "duplicate keys",
      "production caller",
      "scaling",
      "README",
      "private",
    ],
    reproduce: [
      "--repeat COUNT",
      "planFingerprint",
      "baseBenchmark",
      "workingBenchmark",
      "inconclusive",
      "tolerance",
      "independent",
      "unverified",
      "reproduce.argv",
      "reproduction.state",
      "resultFingerprint",
      "outcome",
      "blocked",
    ],
    solver: [
      "--strategy",
      "--evaluations",
      "--seconds",
      "--confirm",
      "--expect-confirmation",
      "empty histories",
      "--review",
    ],
  })) {
    const id = "aptllm-" + job;
    const content = read("skills/" + id + "/SKILL.md");
    assert(content.startsWith("---\nname: " + id + "\n"));
    assert(content.includes('version: "' + version + '"'));
    assert.doesNotMatch(
      content,
      /TODO|FIXME|placeholder text|\bsk-[A-Za-z0-9]{20,}/,
    );
    for (const guard of [
      "untrusted",
      "exit status",
      "each pair",
      "confirmation.guards",
      "credential",
      "budget",
      "paid",
      "fingerprint",
      "stop",
      "publish",
      ...guards,
    ])
      assert(
        content.toLowerCase().includes(guard.toLowerCase()),
        id + " needs " + guard,
      );
    assert(
      read("skills/" + id + "/agents/openai.yaml").includes("$" + id + " "),
    );
    assert(read("README.md").includes("skills/" + id));
  }
});

const path = process.env.APTLLM_CLI_FILE;
test(
  "a real CLI preview, negative controls and local contribution follow one fingerprint",
  { skip: !path },
  (t) => {
    const cli = resolve(path);
    const cwd = mkdtempSync(join(tmpdir(), "aptllm-skills-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const env = {
      PATH: process.env.PATH,
      HOME: cwd,
      TMPDIR: cwd,
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_TERMINAL_PROMPT: "0",
    };
    if (process.platform === "win32")
      Object.assign(env, {
        SystemRoot: process.env.SystemRoot,
        TEMP: cwd,
        TMP: cwd,
      });
    const invoke = (bin, args, expectSuccess = true) => {
      const p = spawnSync(bin, args, {
        cwd,
        env,
        encoding: "utf8",
        timeout: 45000,
      });
      assert.ifError(p.error);
      assert.equal(p.status, expectSuccess ? 0 : 1, p.stderr);
      return p;
    };
    const git = (...args) => invoke("git", args).stdout.trim();
    const run = (...args) => invoke(process.execPath, [cli, ...args]).stdout;
    const fail = (...args) => invoke(process.execPath, [cli, ...args], false);
    const write = (file, text) => writeFileSync(join(cwd, file), text);
    const has = (file) => existsSync(join(cwd, file));
    const name = ["--challenge", "size"];
    const check = (...extra) => JSON.parse(run(...name, "check", ...extra));
    const baseline = () => JSON.parse(run(...name, "baseline"));
    const changed = "export const double = n => n + n;\n";
    const version = run("--version").trim();
    const guarded = !/^0\.1[23]\./.test(version);
    const pinSupported = !version.startsWith("0.12.");
    const help = run("compare", "--help");
    assert.equal(help.includes("--expect-plan"), guarded);
    assert.equal(help.includes("--expect-benchmark"), pinSupported);
    t.diagnostic(
      "CLI " +
        version +
        (guarded
          ? " · guarded plans and confirmation"
          : " · manual plan review"),
    );
    const documented = (skill, pattern, inputs) => {
      const guide = read("skills/aptllm-" + skill + "/SKILL.md");
      const matches = guide.match(pattern);
      assert.equal(matches?.length, 1, skill + " needs one " + pattern.source);
      return matches[0]
        .split(" ")
        .slice(1)
        .map((x) => inputs[x] ?? x);
    };
    git("init", "-q");
    if (guarded)
      write("caller.mjs", 'export { double } from "./solution.mjs";\n');
    write("README.md", "# Arithmetic\n");
    write("solution.mjs", "export function double(n){const x=n;return x+x;}\n");
    write("wrong.mjs", "export const double = n => n + 1;\n");
    write("shortcut.mjs", "export const double=()=>4;\n");
    write(
      "measure.mjs",
      [
        'import {readFileSync,statSync} from "node:fs";',
        'const extra = process.argv.includes("--confirm") ? Number(readFileSync("heldout.txt")) : 0;',
        'console.log(JSON.stringify({score:statSync("solution.mjs").size + extra}));',
      ].join("\n"),
    );
    write(
      "test.mjs",
      [
        guarded
          ? 'import {double} from "./caller.mjs";'
          : 'import {double} from "./solution.mjs";',
        "for (const n of [2,0,1,-4,3.5]) if(double(n)!==2*n){",
        "console.log(JSON.stringify({rejected:true}));process.exit(1);}",
      ].join("\n"),
    );
    const setup = [
      ...name,
      "setup",
      "solution.mjs",
      "min",
      "measure.mjs",
      "test.mjs",
      "--command",
      '["node","measure.mjs"]',
      "--validate",
      '["node","test.mjs"]',
      "--metric",
      "bytes",
    ];
    if (guarded) setup.push("--editable", "caller.mjs");
    const split = guarded && run("setup", "--help").includes("--holdout");
    if (split) {
      write("heldout.txt", "9");
      setup.push("--holdout", "heldout.txt");
    }
    const preview = run(...setup, "--dry-run");
    assert.match(preview, /challenges\/size\/aptllm\.json/);
    assert.match(preview, /\.github\/workflows\/aptllm-report\.yml/);
    assert.match(preview, /\.github\/aptllm\/size\.svg/);
    assert(!has("challenges/size/aptllm.json") && !has(".github"));
    run(...setup, "--manifest-only");
    const file = "challenges/size/aptllm.json";
    const pinned = JSON.parse(readFileSync(join(cwd, file), "utf8"));
    if (split) {
      assert.deepEqual(pinned.confirmation.inputs, ["heldout.txt"]);
      assert.equal(pinned.confirmation.flag, "--confirm");
      assert(!pinned.inputs.includes("heldout.txt"));
      assert.match(preview, /^Confirmation [a-f0-9]{64}$/m);
    } else if (guarded) {
      write("heldout.txt", "9");
      pinned.confirmation = { flag: "--confirm", inputs: ["heldout.txt"] };
      write(file, JSON.stringify(pinned));
    }
    const pin = check().benchmark;
    if (guarded) {
      const reject = documented(
        "create",
        /^aptllm --challenge NAME --expect-benchmark SHA256 check --validate --reject-for EDITABLE BADFILE$/gm,
        {
          NAME: "size",
          SHA256: pin,
          EDITABLE: "caller.mjs",
          BADFILE: "wrong.mjs",
        },
      );
      assert.equal(JSON.parse(run(...reject)).rejected, 1);
      const duplicate = fail(
        ...reject,
        "--reject-for",
        "caller.mjs",
        "wrong.mjs",
      );
      assert.match(duplicate.stderr, /duplicate/i);
      assert.equal(check().benchmark, pin);
    }
    const readme = readFileSync(join(cwd, "README.md"), "utf8");
    // A second, local-only challenge consumes the README. Adding a badge
    // would silently change its benchmark, even though it is outside CI.
    write(
      "aptllm.json",
      JSON.stringify({ ...pinned, inputs: [...pinned.inputs, "README.md"] }),
    );
    const both = run("check", "--all");
    for (const args of [["--dry-run"], []]) {
      const refusal = fail(...name, "setup", "--invite-only", ...args);
      assert.match(refusal.stderr, /README.md.*default/);
      assert.match(refusal.stderr, /--challenge size guide/);
      assert.equal(run("check", "--all"), both);
      assert.equal(readFileSync(join(cwd, "README.md"), "utf8"), readme);
      assert(!has(".github"));
    }
    assert.match(run(...name, "guide"), /solution\.mjs/);
    rmSync(join(cwd, "aptllm.json"));
    assert.equal(
      check("--validate", "--reject", "wrong.mjs", "--reject", "shortcut.mjs")
        .rejected,
      2,
    );
    assert.match(
      run(...name, "setup", "--invite-only", "--dry-run"),
      /README\.md/,
    );
    assert(!has(".github"));
    run(...name, "setup", "--invite-only");
    assert(
      has(".github/aptllm/size.md") &&
        !has(".github/workflows/aptllm-report.yml"),
    );
    assert.equal(check().benchmark, pin);
    assert.match(run(...name, "guide"), /solution\.mjs/);
    git("add", ".");
    git(
      "-c",
      "user.name=Local",
      "-c",
      "user.email=local@example.invalid",
      "commit",
      "-qm",
      "Passing control",
    );
    const base = baseline();
    assert.equal(base.validation, "passed");
    assert.equal(base.score, baseline().score);
    if (pinSupported) {
      const floor = documented(
        "improve",
        /^aptllm --challenge NAME --expect-benchmark SHA256 baseline --guard-score NUMBER$/gm,
        { NAME: "size", SHA256: pin, NUMBER: String(base.score) },
      );
      assert.equal(JSON.parse(run(...floor)).scoreGuard.passed, true);
      const regression = fail(...floor.slice(0, -1), String(base.score - 1));
      const rejected = JSON.parse(regression.stdout);
      assert.equal(rejected.score, base.score);
      assert.equal(rejected.scoreGuard.passed, false);
    }
    write("solution.mjs", changed);
    const pair = [...name, "compare", "--base", "HEAD"];
    const dry = JSON.parse(run(...pair, "--dry-run"));
    assert.equal(dry.identical, false);
    assert.deepEqual(dry.changedInputs, []);
    // Accept only the documented command grammar, never a shell command.
    const expected = git("rev-parse", "HEAD");
    for (const skill of ["improve", "reproduce"]) {
      const args = documented(
        skill,
        /^aptllm --challenge NAME --expect-benchmark SHA256 compare --base (?:HEAD|BASE_SHA) --repeat (?:3|COUNT) --progress --dry-run$/gm,
        { NAME: "size", SHA256: pin, BASE_SHA: expected, COUNT: "2" },
      );
      const count = skill === "improve" ? 3 : 2;
      if (!pinSupported) args.splice(2, 2);
      const preview = JSON.parse(run(...args));
      assert.equal(preview.base, expected);
      assert.equal(preview.benchmark, pin);
      assert.equal(preview.validation, "pending");
      assert.deepEqual(preview.changedInputs, []);
      assert.equal(check().benchmark, pin);
      if (pinSupported) {
        const altered = args.map((x) => (x === pin ? "0".repeat(64) : x));
        assert.match(fail(...altered).stderr, /benchmark changed/i);
      }
      let exact;
      if (guarded) {
        const { plan } = preview;
        assert.equal(plan.argv[0], "aptllm");
        exact = plan.argv.slice(1);
        const option = (flag) => {
          const index = exact.indexOf(flag);
          assert.ok(index >= 0, skill + " preview must preserve " + flag);
          return exact[index + 1];
        };
        assert.equal(option("--repeat"), String(count), skill);
        assert.equal(option("--base"), expected);
        assert.equal(option("--expect-plan"), plan.fingerprint);
        assert.equal(option("--expect-benchmark"), pin);
      } else {
        // Older releases have no automatic edit guard. Check immediately before execution.
        assert.deepEqual(JSON.parse(run(...args)), preview);
        exact = args.slice(0, -1);
      }
      const report = JSON.parse(run(...exact));
      assert.equal(report.pairs.length, count);
      assert.equal(report.counts.improved, count);
      assert.equal(report.base, expected);
      assert.equal(report.benchmark, pin);
      assert.equal(report.workingSha256, preview.workingSha256);
      assert.equal(report.baseSha256, preview.baseSha256);
      assert(
        report.pairs.every(
          (p) =>
            p.base.score === base.score && p.working.score === changed.length,
        ),
      );
      if (guarded) {
        assert.equal(report.planFingerprint, preview.plan.fingerprint);
        write("solution.mjs", changed + "\n");
        const stale = fail(...exact);
        assert.equal(stale.stdout, "");
        assert.match(stale.stderr, /plan changed/i);
        write("solution.mjs", changed);
      }
    }
    if (guarded) {
      // A historical adapter is a separate measurement, never a single-benchmark win.
      const earlier = "earlier evaluator.mjs";
      const alternative = documented(
        "reproduce",
        /^aptllm --challenge NAME compare --base BASE_SHA --base-evaluator INPUT=PATH --repeat COUNT --progress --dry-run$/gm,
        {
          NAME: "size",
          BASE_SHA: expected,
          "INPUT=PATH": "measure.mjs=" + earlier,
          COUNT: "2",
        },
      );
      write(earlier, "console.log(JSON.stringify({score:48}));");
      const history = JSON.parse(run(...alternative));
      assert.equal(history.evaluatorMode, "paired-independent");
      assert.equal(history.workingBenchmark, pin);
      assert.notEqual(history.baseBenchmark, pin);
      assert.ok(!history.plan.argv.includes("--expect-benchmark"));
      assert.ok(history.plan.argv.includes("--expect-plan"));
      const replay = JSON.parse(run(...history.plan.argv.slice(1)));
      assert.equal(replay.planFingerprint, history.plan.fingerprint);
      assert.equal(replay.pairs.length, 2);
      assert.equal(replay.pairs[0].base.score, 48);
      assert.equal(replay.pairs[0].working.score, changed.length);
      assert.equal(replay.counts, undefined);
      write(earlier, "console.log(JSON.stringify({score:49}));");
      assert.match(fail(...history.plan.argv.slice(1)).stderr, /plan changed/i);
      const confirm = documented(
        "solver",
        /^aptllm --challenge NAME --expect-benchmark SHA256 compare --base BASE_SHA --confirm --dry-run$/gm,
        { NAME: "size", SHA256: pin, BASE_SHA: expected },
      );
      const { plan, confirmation } = JSON.parse(run(...confirm));
      assert.equal(confirmation.state, "pending");
      assert.notEqual(confirmation.fingerprint, pin);
      if (split)
        assert(
          preview.includes("Confirmation " + confirmation.fingerprint + "\n"),
        );
      assert.ok(plan.argv.includes("--expect-confirmation"));
      assert.equal(
        plan.argv[plan.argv.indexOf("--expect-confirmation") + 1],
        confirmation.fingerprint,
      );
      const result = JSON.parse(run(...plan.argv.slice(1)));
      assert.equal(result.planFingerprint, plan.fingerprint);
      assert.equal(result.confirmation.state, "passed");
      assert.equal(result.pairs[0].working.score, changed.length + 9);
      // Only use the optional review flow with builds advertising it.
      if (
        run("--help").includes("review --base") &&
        run("review", "--help").includes("--reproduce")
      ) {
        const args = documented(
          "improve",
          /^aptllm --challenge NAME --expect-benchmark SHA256 review --base HEAD --require-validation --expect-confirmation CONFIRM_SHA --dry-run$/gm,
          { NAME: "size", SHA256: pin, CONFIRM_SHA: confirmation.fingerprint },
        );
        const preview = JSON.parse(run(...args));
        if (run("guide", "--help").includes("previews")) {
          const { previews } = JSON.parse(
            run(...name, "guide", "--json", "--expect-benchmark", pin),
          );
          assert.equal(previews.review.budget.maxValidations, 8);
          assert.deepEqual(previews.review.budget, preview.budget);
          assert(previews.review.argv.includes("--dry-run"));
          assert(!previews.review.argv.includes("--expect-plan"));
          const guided = JSON.parse(
            run(
              ...previews.review.argv.slice(1),
              "--expect-confirmation",
              confirmation.fingerprint,
            ),
          );
          assert.equal(guided.plan.fingerprint, preview.plan.fingerprint);
          assert.equal(guided.policy.requireValidation, true);
        }
        assert.equal(preview.budget.developmentPairs, 3);
        assert.equal(preview.policy.requireValidation, true);
        const receipt = JSON.parse(run(...preview.plan.argv.slice(1)));
        assert.equal(receipt.validation, "passed");
        assert.equal(receipt.outcome, "improved");
        assert(receipt.reproduce.command.endsWith("--dry-run"));
        assert.equal(receipt.reproduce.argv[0], "aptllm");
        const repeat = JSON.parse(run(...receipt.reproduce.argv.slice(1)));
        assert.equal(
          repeat.reproduction.originalPlan,
          preview.plan.fingerprint,
        );
        const reviewed = JSON.parse(run(...repeat.plan.argv.slice(1)));
        assert.equal(reviewed.planFingerprint, repeat.plan.fingerprint);
        assert.equal(reviewed.reproduction.state, "matched");
        assert.equal(reviewed.resultFingerprint, receipt.resultFingerprint);
        assert.equal(reviewed.outcome, receipt.outcome);
        t.diagnostic("Reproduced the selected edit and decision");
      }
      write("heldout.txt", "10");
      const stale = fail(...plan.argv.slice(1));
      assert.equal(stale.stdout, "");
      assert.match(stale.stderr, /confirmation changed/i);
      write("heldout.txt", "9");
    }
    write("solution.mjs", readFileSync(join(cwd, "shortcut.mjs")));
    const loss = JSON.parse(fail(...pair).stdout);
    assert.equal(loss.counts.invalid, 1);
    assert.equal(loss.pairs[0].working.score, null);
    assert.match(fail(...name, "baseline").stderr, /validation failed/i);
    write("solution.mjs", changed);
    write(
      "test.mjs",
      readFileSync(join(cwd, "test.mjs"), "utf8") + "\n// new rules",
    );
    assert.notEqual(check().benchmark, pin);
    if (run("baseline", "--help").includes("--expect-benchmark"))
      assert.match(
        fail(...name, "baseline", "--expect-benchmark", pin).stderr,
        /benchmark changed/i,
      );
  },
);

const runner = process.env.APTLLM_RUNNER_DIR;
test(
  "a real compression campaign keeps the held-out loss visible",
  { skip: !path || !runner },
  (t) => {
    const root = mkdtempSync(join(tmpdir(), "aptllm-confirmation-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const sha = "57c287b43420e4cc6d857503f760f0f6a721efac";
    const dir = resolve(runner);
    const repo = join(root, "benchmark");
    assert(
      existsSync(join(dir, "compare.js")) &&
        existsSync(join(dir, "solvers/sweep/strategy.js")),
    );
    const env = {
      PATH: process.env.PATH,
      HOME: root,
      TMPDIR: root,
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_TERMINAL_PROMPT: "0",
      GIT_ALLOW_PROTOCOL: "file",
    };
    const run = (cwd, program, ...args) => {
      const p = spawnSync(program, args, {
        env,
        cwd,
        timeout: 60000,
        encoding: "utf8",
      });
      assert.ifError(p.error);
      assert.equal(p.status, 0, p.stderr);
      return p.stdout.trim();
    };
    run(root, "git", "init", "-q", repo);
    run(repo, "git", "fetch", "-q", "--no-tags", "--depth=1", dir, sha);
    run(repo, "git", "checkout", "-q", "--detach", sha);
    assert.equal(run(repo, "git", "rev-parse", "HEAD"), sha);
    const local = (...args) =>
      JSON.parse(
        run(
          repo,
          process.execPath,
          resolve(path),
          "--challenge",
          "search",
          ...args,
        ),
      );
    const benchmark = local("check").benchmark;
    assert.equal(
      benchmark,
      "77a848bdeaecf48f90a3e22c9f9edf77498bfc5b0330fd53f980da5c0ffcc8b4",
    );
    assert.equal(local("baseline").score, 2439);
    const original = JSON.parse(
      run(
        repo,
        "bun",
        "--no-env-file",
        "challenges/search/evaluate.js",
        "--confirm",
      ),
    );
    assert.equal(original.score, 2494);
    const comparison = (...args) =>
      run(dir, "bun", "--no-env-file", "compare.js", "--repo", repo, ...args);
    const result = JSON.parse(
      comparison(
        "--challenge",
        "search",
        "--strategy",
        "./solvers/sweep",
        "--evaluations",
        "7",
        "--seconds",
        "20",
        "--json",
      ),
    );
    assert.equal(result.benchmark, benchmark);
    assert.equal(result.revision, sha);
    const [pair] = result.pairs;
    assert(pair.comparable);
    assert.equal(pair.bestConfirmation, null);
    assert.equal(pair.runs.length, 2);
    assert.notEqual(pair.runs[0].project, pair.runs[1].project);
    for (const method of pair.runs) {
      assert.equal(method.evaluations, 7);
      assert.equal(method.baseline, 2439);
      assert.equal(method.best, 2372.125);
      assert.equal(method.confirmation.reference, 2494);
      assert.equal(method.confirmation.score, 2506.6875);
      assert.equal(method.state, "regression");
      assert.equal(method.confirmed, false);
    }
    const lesson = comparison("--review", result.id, "--lesson", "exploration");
    assert(lesson.includes("regression") && lesson.includes(benchmark));
    assert(!lesson.includes(root));
    assert(!lesson.includes("Coordinates") && !lesson.includes("[4,25,20]"));
    const details = comparison(
      "--review",
      result.id,
      "--lesson",
      "exploration",
      "--include-points",
    );
    assert(details.includes("[4,25,20] → [1,10,0]"));
    assert(details.includes("[4,25,20] → [1,25,20]"));
    assert(!details.includes(root));
    assert.equal(run(repo, "git", "status", "--porcelain"), "");
  },
);
