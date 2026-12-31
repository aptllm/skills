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
      "compare --base HEAD --dry-run",
      "production caller",
      "confirmation",
      "guard",
      "failed hypothesis",
    ],
    create: [
      "--manifest-only --dry-run",
      "--invite-only --dry-run",
      "--reject WRONG --reject SHORTCUT",
      "README",
      "private",
    ],
    reproduce: [
      "--repeat COUNT",
      "inconclusive",
      "tolerance",
      "independent",
      "unverified",
    ],
    solver: [
      "--strategy",
      "--evaluations",
      "--seconds",
      "--confirm",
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
    git("init", "-q");
    write("README.md", "# Arithmetic\n");
    write("solution.mjs", "export function double(n){const x=n;return x+x;}\n");
    write("wrong.mjs", "export const double = n => n + 1;\n");
    write("shortcut.mjs", "export const double=()=>4;\n");
    write(
      "measure.mjs",
      [
        'import {statSync} from "node:fs";',
        'console.log(JSON.stringify({score:statSync("solution.mjs").size}));',
      ].join("\n"),
    );
    write(
      "test.mjs",
      [
        'import {double} from "./solution.mjs";',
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
    const preview = run(...setup, "--dry-run");
    assert.match(preview, /challenges\/size\/aptllm\.json/);
    assert.match(preview, /\.github\/workflows\/aptllm-report\.yml/);
    assert.match(preview, /\.github\/aptllm\/size\.svg/);
    assert(!has("challenges/size/aptllm.json") && !has(".github"));
    run(...setup, "--manifest-only");
    const pin = check().benchmark;
    const pinned = JSON.parse(
      readFileSync(join(cwd, "challenges/size/aptllm.json"), "utf8"),
    );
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
    write("solution.mjs", changed);
    const pair = [...name, "compare", "--base", "HEAD"];
    const dry = JSON.parse(run(...pair, "--dry-run"));
    assert.equal(dry.identical, false);
    assert.deepEqual(dry.changedInputs, []);
    const comparison = JSON.parse(run(...pair, "--repeat", "3", "--progress"));
    assert.equal(comparison.base, git("rev-parse", "HEAD"));
    assert.equal(comparison.benchmark, pin);
    assert.equal(comparison.counts.improved, 3);
    assert(
      comparison.pairs.every(
        (p) =>
          p.base.score === base.score && p.working.score === changed.length,
      ),
    );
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
