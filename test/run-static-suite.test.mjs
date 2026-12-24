import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildStaticSuiteSteps, staticStepShard, staticSuiteShards } from "../scripts/run-static-suite.mjs";

function runWithTimeout(value, args = []) {
  const cwd = mkdtempSync(path.join(os.tmpdir(), "crabpot-static-timeout-"));
  try {
    mkdirSync(path.join(cwd, "scripts"));
    writeFileSync(path.join(cwd, "scripts/check-openclaw-plugin-contracts.mjs"),
      'console.log("synthetic static command executed"); process.exit(23);\n');
    const env = { ...process.env };
    if (value === undefined) delete env.CRABPOT_STATIC_STEP_TIMEOUT_MS;
    else env.CRABPOT_STATIC_STEP_TIMEOUT_MS = value;
    return spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/run-static-suite.mjs", import.meta.url)), ...args], {
      cwd, env, encoding: "utf8", timeout: 10_000,
    });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test("static suite rejects malformed step timeouts before starting a command", () => {
  for (const value of ["1.5", "10ms", "-1", "0", "2147483648"]) {
    const result = runWithTimeout(value);
    assert.ifError(result.error);
    assert.notEqual(result.status, 0, JSON.stringify(value));
    assert.match(result.stderr, /CRABPOT_STATIC_STEP_TIMEOUT_MS must be a positive integer timeout/, JSON.stringify(value));
    assert.equal(result.stdout, "", "invalid settings must not start the first step");
  }
});

test("static suite preserves absent, empty, and valid step timeout settings", () => {
  for (const value of [undefined, "", "10000"]) {
    const result = runWithTimeout(value);
    assert.ifError(result.error);
    assert.equal(result.status, 23, JSON.stringify(value));
    assert.match(result.stdout, /synthetic static command executed/);
    assert.equal(result.stderr, "");
  }
});

test("static suite rejects missing option values before starting any step", () => {
  for (const flag of ["--openclaw", "--fixture-set", "--openclaw-track", "--plugin-track", "--policy", "--profile-runs"]) {
    for (const trailing of [[], [""], ["--write-reports"]]) {
      const result = runWithTimeout(undefined, [flag, ...trailing]);
      assert.ifError(result.error);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, new RegExp(`${flag} requires a value`));
      assert.equal(result.stdout, "", "invalid arguments must not start a suite step");
    }
  }
});

test("release policy reaches the checker and preserves its failure exit code", () => {
  const cwd = mkdtempSync(path.join(os.tmpdir(), "crabpot-static-policy-"));
  try {
    for (const [, args] of buildStaticSuiteSteps({ pluginInspectorSmoke: true })) {
      const file = args[0] === "--test" ? args.at(-1).replaceAll("*", "empty") : args[0];
      mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
      writeFileSync(path.join(cwd, file), args[0] === "--test" ? "" : [
        'import path from "node:path";',
        'console.log("suite-command:" + JSON.stringify({ script: path.basename(process.argv[1]), args: process.argv.slice(2) }));',
        'if (process.argv[1].endsWith("check-ci-policy.mjs") && process.argv.includes("--strict")) process.exit(31);',
      ].join("\n"));
    }
    const env = { ...process.env, CRABPOT_STATIC_STEP_TIMEOUT_MS: "10000" };
    delete env.NODE_TEST_CONTEXT;
    for (const policy of ["dashboard", "release"]) {
      const result = spawnSync(process.execPath, [
        fileURLToPath(new URL("../scripts/run-static-suite.mjs", import.meta.url)), "--policy", policy,
      ], {
        cwd, env, encoding: "utf8", timeout: 30_000,
      });
      assert.ifError(result.error);
      const commands = result.stdout.split("\n").filter((line) => line.startsWith("suite-command:"))
        .map((line) => JSON.parse(line.slice("suite-command:".length)));
      assert.deepEqual(commands.at(-1), {
        script: "check-ci-policy.mjs", args: ["--check", ...(policy === "release" ? ["--strict"] : [])],
      }, result.stderr);
      assert.equal(commands.some(({ script }) => script === "run-plugin-inspector-smoke.mjs"), policy === "release");
      assert.equal(result.status, policy === "release" ? 31 : 0, result.stderr);
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("static suite keeps the dashboard gate broad and target-explicit", () => {
  const steps = buildStaticSuiteSteps({
    openclawArgs: ["--openclaw", "./openclaw"],
    pluginInspectorSmoke: true,
    policyArgs: [],
    profileArgs: ["--runs", "2"],
  });

  const rendered = steps.map(([command, args]) => [command, args.join(" ")]);

  assert.deepEqual(rendered[0], ["node", "scripts/check-openclaw-plugin-contracts.mjs"]);
  assert.deepEqual(rendered[1], ["node", "scripts/sync-fixtures.mjs --materialize --openclaw ./openclaw"]);
  assert.ok(rendered.some(([command, args]) => command === "node" && args === "--test --test-concurrency=1 test/*.test.mjs"));
  assert.ok(
    rendered.some(([command, args]) => command === "node" && args === "scripts/run-plugin-inspector-smoke.mjs --check"),
  );
  assert.ok(rendered.some(([, args]) => args === "scripts/run-contract-smoke.mjs --strict --openclaw ./openclaw"));
  assert.equal(rendered.some(([, args]) => args.startsWith("scripts/behavior-eval.mjs")), false);
  assert.ok(rendered.some(([, args]) => args === "scripts/import-loop-profile.mjs --check --runs 2"));
  assert.ok(rendered.some(([, args]) => args === "scripts/profile-contract-runtime.mjs --check --openclaw ./openclaw --runs 2"));
  assert.ok(rendered.some(([, args]) => args === "scripts/check-ci-policy.mjs --check"));
});

test("static suite can skip the runtime profile without dropping other gates", () => {
  const full = buildStaticSuiteSteps({ openclawArgs: ["--openclaw", "./openclaw"] });
  const fast = buildStaticSuiteSteps({ openclawArgs: ["--openclaw", "./openclaw"], skipRuntimeProfile: true });
  const isProfile = ([, args]) => args[0] === "scripts/profile-contract-runtime.mjs";
  assert.equal(full.filter(isProfile).length, 1);
  assert.equal(fast.filter(isProfile).length, 0);
  assert.deepEqual(fast, full.filter((step) => !isProfile(step)));
});

test("static suite shards partition every gate exactly once", () => {
  const options = {
    openclawArgs: ["--openclaw", "./openclaw"],
    pluginInspectorSmoke: true,
    profileArgs: ["--runs", "3"],
    fixtureEnv: { CRABPOT_PLUGIN_TRACK: "latest" },
  };
  const render = (steps) => steps.map(([, args]) => args.join(" "));
  const isSetup = ([, args]) => staticStepShard(args) === "setup";
  const full = buildStaticSuiteSteps(options);
  const gates = full.filter((step) => !isSetup(step)).map(([, args]) => args.join(" "));
  const sharded = staticSuiteShards.filter((shard) => shard !== "all").flatMap((shard) => {
    const steps = buildStaticSuiteSteps({ ...options, shard });
    // Every shard materializes fixtures before running its own gates.
    assert.deepEqual(render(steps.slice(0, 2)), render(full.slice(0, 2)), shard);
    return steps.filter((step) => !isSetup(step)).map(([, args]) => args.join(" "));
  });
  assert.deepEqual([...sharded].sort(), [...gates].sort());
  assert.equal(new Set(sharded).size, sharded.length);
  const reports = render(buildStaticSuiteSteps({ ...options, shard: "reports" }));
  assert.ok(reports.indexOf("scripts/run-report-suite.mjs --check --openclaw ./openclaw") < reports.indexOf("scripts/check-ci-policy.mjs --check"));
  // The runtime profile owns its own lane so it never lengthens another shard.
  assert.deepEqual(render(buildStaticSuiteSteps({ ...options, shard: "profile" })).at(-1),
    "scripts/profile-contract-runtime.mjs --check --openclaw ./openclaw --runs 3");
  assert.throws(() => buildStaticSuiteSteps({ shard: "nope" }), /unknown static suite shard/);
});

test("publication selects only the supervised writing report suite", () => {
  const steps = buildStaticSuiteSteps({ publicationReports: true, openclawArgs: ["--openclaw", "./openclaw"] });
  assert.deepEqual(steps, [["node", ["scripts/run-report-suite.mjs", "--publication-reports", "--run-report", "--openclaw", "./openclaw"], {}]]);
});

test("static suite checks behavior eval reports only for default committed targets", () => {
  const steps = buildStaticSuiteSteps();
  const rendered = steps.map(([, args]) => args.join(" "));

  assert.ok(rendered.includes("scripts/behavior-eval.mjs --check"));
});

test("static suite can focus operational report steps without filtering unit tests", () => {
  const steps = buildStaticSuiteSteps({
    fixtureEnv: {
      CRABPOT_FIXTURE_SET: "openclaw-beta",
      CRABPOT_PLUGIN_TRACK: "source-pack",
    },
  });

  const testStep = steps.find(([, args]) => args.join(" ") === "--test --test-concurrency=1 test/*.test.mjs");
  const reportStep = steps.find(([, args]) => args.join(" ") === "scripts/run-report-suite.mjs --check");

  assert.equal(testStep[2].CRABPOT_FIXTURE_SET, undefined);
  assert.equal(testStep[2].CRABPOT_PLUGIN_TRACK, undefined);
  assert.equal(reportStep[2].CRABPOT_FIXTURE_SET, "openclaw-beta");
  assert.equal(reportStep[2].CRABPOT_PLUGIN_TRACK, "source-pack");
});


test("static suite runs every corpus input in its own bounded integration step", () => {
  const steps = buildStaticSuiteSteps();
  const testSteps = steps.filter(([, args]) => args.includes("--test"));
  assert.deepEqual(testSteps.map(([, args]) => args.at(-1)), [
    "test/*.test.mjs",
    "test/corpus/host.test.mjs",
    "test/corpus/no-host.test.mjs",
    "test/corpus/beta.test.mjs",
  ]);
  for (const [, args, env] of testSteps) {
    assert.ok(args.includes("--test-concurrency=1"));
    assert.match(env.NODE_OPTIONS, /(?:^| )--max-old-space-size=2048$/);
    assert.equal(env.CRABPOT_FIXTURE_SET, undefined);
    if (!args.at(-1).includes("*")) assert.ok(existsSync(new URL(`../${args.at(-1)}`, import.meta.url)));
  }
  const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(packageJson.scripts.test, /node scripts\/run-tests\.mjs$/);
});


test("test steps preserve Node options while enforcing their heap budget", () => {
  const previous = process.env.NODE_OPTIONS;
  process.env.NODE_OPTIONS = "--conditions=crabpot-test --max-old-space-size=4096";
  try {
    const testSteps = buildStaticSuiteSteps().filter(([, args]) => args.includes("--test"));
    assert.equal(testSteps.length, 4);
    for (const [, , env] of testSteps) {
      assert.equal(env.NODE_OPTIONS, "--conditions=crabpot-test --max-old-space-size=4096 --max-old-space-size=2048");
    }
  } finally {
    if (previous === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = previous;
  }
});
