#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { readOptionValue } from "./cli-args.mjs";
import { runCommandStep, runStaticStep } from "./static-step.mjs";
import { buildTestSteps } from "./run-tests.mjs";
import { executeCiStep, readCiRun, reportKeyForCommand, startCiRun } from "./ci-report-handoff.mjs";
import { reportSuiteSteps } from "./run-report-suite.mjs";

// Declared before main() runs at module evaluation (see staticStepShard).
export const staticSuiteShards = Object.freeze(["all", "host", "corpus", "inspect", "reports", "profile"]);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const openclawArgs = args.openclawPath ? ["--openclaw", args.openclawPath] : [];
  const profileArgs = args.profileRuns ? ["--runs", args.profileRuns] : [];
  const skipRuntimeProfile = args.skipRuntimeProfile;
  const shard = args.shard;
  const pluginInspectorSmoke = args.pluginInspectorSmoke || args.policy === "release";
  const fixtureEnv = {
    ...(args.fixtureSet ? { CRABPOT_FIXTURE_SET: args.fixtureSet } : {}),
    ...(args.pluginTrack ? { CRABPOT_PLUGIN_TRACK: args.pluginTrack } : {}),
    ...(args.openclawTrack ? { CRABPOT_OPENCLAW_TRACK: args.openclawTrack } : {}),
  };
  if (args.openclawPath) {
    process.env.CRABPOT_TEST_OPENCLAW_PATH = args.openclawPath;
  }

  const steps = buildStaticSuiteSteps({
    fixtureEnv,
    openclawArgs,
    pluginInspectorSmoke,
    policyArgs: args.policy === "release" ? ["--strict"] : [],
    profileArgs,
    skipRuntimeProfile,
    shard,
    writeReports: args.writeReports,
    publicationReports: args.publicationReports,
  });
  process.exitCode = runStaticSuite(steps, {
    writeReports: args.writeReports || args.publicationReports,
    ...(args.publicationReports ? {
      execute: (command, commandArgs, env, index, total) =>
        runCommandStep(command, commandArgs, { env, index, total }),
    } : {}),
  });
}

export function runStaticSuite(steps, { writeReports = false, root = process.cwd(), execute = runStaticStep } = {}) {
  let report = writeReports ? startCiRun(steps.flatMap(([, args], index) => args[0] === "scripts/run-report-suite.mjs"
    ? reportSuiteSteps(args.slice(1))
    : [{ id: `static-${index + 1}`, command: args.join(" "), report: reportKeyForCommand(args) }]), root) : null;
  for (let index = 0; index < steps.length; index += 1) {
    const [command, args, env] = steps[index];
    const step = report?.steps.find((item) => item.id === `static-${index + 1}`);
    const callback = () => execute(command, args, env, index + 1, steps.length);
    let status;
    if (args[0] === "scripts/run-report-suite.mjs") {
      let failure;
      try { status = callback(); } catch (error) { failure = error; }
      finally {
        // The child owns individual report outcomes, including partial failure.
        // Reload even after a timeout before any later parent step saves state.
        if (report) {
          try { report = readCiRun(root); } catch (error) {
            if (failure) throw new AggregateError([failure, error], "Report suite and handoff reload both failed");
            throw error;
          }
        }
      }
      if (failure) throw failure;
      if (status === 0 && report && reportSuiteSteps(args.slice(1)).some(({ id }) =>
        report.steps.find((item) => item.id === id)?.state !== "passed")) {
        throw new Error("Report suite exited without completing every selected producer");
      }
    } else {
      status = step ? executeCiStep(report, step, callback, root) : callback();
    }
    if (status !== 0) return status;
  }
  return 0;
}

export function buildStaticSuiteSteps({
  fixtureEnv = {},
  openclawArgs = [],
  pluginInspectorSmoke = false,
  policyArgs = [],
  profileArgs = [],
  skipRuntimeProfile = false,
  shard = "all",
  writeReports = false,
  publicationReports = false,
} = {}) {
  assertShard(shard);
  if (publicationReports) {
    return [["node", ["scripts/run-report-suite.mjs", "--publication-reports", "--run-report", ...openclawArgs], fixtureEnv]];
  }
  const steps = [
    ["node", ["scripts/check-openclaw-plugin-contracts.mjs"]],
    ["node", ["scripts/sync-fixtures.mjs", "--materialize", ...openclawArgs]],
    ...buildTestSteps(),
    ...(Object.keys(fixtureEnv).length > 0
      ? [["node", ["scripts/sync-fixtures.mjs", "--materialize", ...openclawArgs], fixtureEnv]]
      : []),
    ["node", ["scripts/sync-fixtures.mjs", "--check"], fixtureEnv],
    ["node", ["scripts/run-contract-smoke.mjs", "--strict", ...openclawArgs], fixtureEnv],
    ["node", ["scripts/inspect-fixtures.mjs", "--check"], fixtureEnv],
    ...(pluginInspectorSmoke ? [["node", ["scripts/run-plugin-inspector-smoke.mjs", "--check"], fixtureEnv]] : []),
    ["node", ["scripts/check-generated-surface-fixture.mjs", "--check", ...openclawArgs], fixtureEnv],
    ...(openclawArgs.length === 0 ? [["node", ["scripts/behavior-eval.mjs", "--check"], fixtureEnv]] : []),
    ["node", ["scripts/run-report-suite.mjs", "--check", ...openclawArgs], fixtureEnv],
    ["node", ["scripts/import-loop-profile.mjs", "--check", ...profileArgs], fixtureEnv],
    // The runtime profile measures each whole-corpus inspection once and the
    // producers that share it per sample (~10 min on ubuntu-latest).
    ...(skipRuntimeProfile ? [] : [["node", ["scripts/profile-contract-runtime.mjs", "--check", ...openclawArgs, ...profileArgs], fixtureEnv]]),
    ["node", ["scripts/check-ci-policy.mjs", "--check", ...policyArgs], fixtureEnv],
  ];
  const selected = shard === "all" ? steps : steps.filter(([, args]) => {
    const owner = staticStepShard(args);
    return owner === "setup" || owner === shard;
  });
  // Test-only shards do not need the track-specific rematerialization that
  // precedes the operational gates.
  while (shard !== "all" && selected.length > 2 && staticStepShard(selected.at(-1)[1]) === "setup") selected.pop();
  return writeReports ? selected.map(([command, args, env]) => [command,
    (reportKeyForCommand(args) || args[0] === "scripts/run-report-suite.mjs") && args.includes("--check")
      ? [...args, "--write", ...(["scripts/check-ci-policy.mjs", "scripts/run-report-suite.mjs"].includes(args[0]) ? ["--run-report"] : [])]
      : args, env]) : selected;
}

// Parallel PR lanes. Each shard repeats the cheap setup (contract check and
// fixture materialization, ~1 min) and owns a disjoint slice of the gates,
// sized so no shard exceeds ~7 min on ubuntu-latest at 59 fixtures:
//   host     corpus host integration                         (~6 min)
//   corpus   unit tests + no-host and beta corpus            (~6 min)
//   inspect  fixture inspection + Plugin Inspector smoke     (~6.5 min)
//   reports  manifest/contract checks, report suite, policy  (~6 min)
//   profile  runtime profile                                 (~10 min)
// The policy gate reads the compatibility report, so it stays with the report suite.

export function staticStepShard(args) {
  const [first, , file] = args;
  if (first === "--test") {
    if (file === "test/corpus/host.test.mjs") return "host";
    return "corpus";
  }
  switch (first) {
    case "scripts/check-openclaw-plugin-contracts.mjs":
      return "setup";
    case "scripts/sync-fixtures.mjs":
      return args.includes("--materialize") ? "setup" : "reports";
    case "scripts/inspect-fixtures.mjs":
    case "scripts/run-plugin-inspector-smoke.mjs":
      return "inspect";
    case "scripts/profile-contract-runtime.mjs":
      return "profile";
    default:
      return "reports";
  }
}

function assertShard(shard) {
  if (!staticSuiteShards.includes(shard)) {
    throw new Error(`unknown static suite shard: ${shard} (expected one of ${staticSuiteShards.join(", ")})`);
  }
  return shard;
}

function parseArgs(argv) {
  const args = {
    openclawPath: "",
    fixtureSet: "",
    openclawTrack: "",
    pluginInspectorSmoke: false,
    pluginTrack: "",
    policy: "dashboard",
    profileRuns: "",
    skipRuntimeProfile: false,
    shard: "all",
    writeReports: false,
    publicationReports: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--publication-reports") {
      args.publicationReports = true;
      continue;
    }
    if (arg === "--write-reports") {
      args.writeReports = true;
      continue;
    }
    if (arg === "--openclaw") {
      args.openclawPath = readOptionValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--plugin-inspector-smoke") {
      args.pluginInspectorSmoke = true;
      continue;
    }
    if (arg === "--fixture-set") {
      args.fixtureSet = readOptionValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--openclaw-track") {
      args.openclawTrack = readOptionValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--plugin-track") {
      args.pluginTrack = readOptionValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--policy") {
      args.policy = assertPolicy(readOptionValue(argv, index, arg));
      index += 1;
      continue;
    }
    if (arg === "--shard") {
      args.shard = assertShard(readOptionValue(argv, index, arg));
      index += 1;
      continue;
    }
    if (arg === "--skip-runtime-profile") {
      args.skipRuntimeProfile = true;
      continue;
    }
    if (arg === "--profile-runs") {
      args.profileRuns = readOptionValue(argv, index, arg);
      index += 1;
    }
  }

  return args;
}

function assertPolicy(policy) {
  if (!["dashboard", "release"].includes(policy)) {
    throw new Error(`unknown static suite policy: ${policy}`);
  }
  return policy;
}
