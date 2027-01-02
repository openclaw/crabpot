#!/usr/bin/env node
import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { Transform } from "node:stream";
import { finished } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { buildWorkspacePlan } from "./workspace-plan.mjs";
import { readConfiguredManifest, readManifest, repoRoot } from "./manifest-lib.mjs";
import { portableCommand } from "./portable-command.mjs";
import {
  finishLockedNpmInstall,
  lockedNpmDirectory,
  lockedNpmSteps,
  prepareLockedNpmInstall,
} from "./locked-npm-fixture.mjs";
import { resolveFixtureSet } from "./resolve-fixture-set.mjs";

const MAX_FAILURE_OUTPUT_CHARS = 32768;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const scopeErrors = validateExecutionScope({ args });
  if (scopeErrors.length > 0) throw new Error(scopeErrors.join("\n"));
  const manifest = await readManifest();
  const blockedFailuresByFixture = new Map(
    manifest.fixtures.map((fixture) => [fixture.id, fixture.execution?.blockedFailures ?? []]),
  );
  let config;
  if (args.fixture) {
    const configured = await readConfiguredManifest();
    const fixture = configured.fixtures.find((item) => item.id === args.fixture);
    if (!fixture) throw new Error(`workspace execution selected unknown fixture: ${args.fixture}`);
    config = { ...configured, rootDir: repoRoot, fixtures: [fixture] };
  }
  const plan = await buildWorkspacePlan({ openclawPath: args.openclawPath, config });
  const selectedFixtureIds = await resolveSelectedFixtureIds(plan, args);
  const fixturesById = new Map(manifest.fixtures.map((fixture) => [fixture.id, fixture]));
  const selected = selectWorkspaceSteps(plan, { ...args, fixtureIds: selectedFixtureIds });
  for (const item of selected) {
    const fixture = fixturesById.get(item.fixture);
    if (fixture?.package?.installFromShim) {
      item.steps = lockedNpmSteps(item.steps, fixture.package);
    }
  }
  const errors = validateExecutionRequest({
    args,
    selected,
    fixtureExists: !args.fixture || plan.fixtures.some((fixture) => fixture.id === args.fixture),
  });

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }

  if (args.dryRun) {
    console.log(JSON.stringify({ mode: "dry-run", selected }, null, 2));
    return;
  }

  if (selected.length === 0) {
    const profileId = args.fixture ?? args.fixtureSet;
    await writeExecutionProfile(profileId, []);
    console.log(`workspace execution: no entrypoints selected for ${profileId}`);
    return;
  }

  const profiles = [];
  const failures = [];
  const profileId = args.fixture ?? args.fixtureSet;
  for (const item of selected) {
    const fixture = fixturesById.get(item.fixture);
    const lockedNpm = fixture?.package?.installFromShim
      ? { fixture, ready: false }
      : undefined;
    for (const step of item.steps) {
      let result;
      try {
        result = await runStep(step, lockedNpm);
      } catch (error) {
        if (!args.continueOnError) {
          throw error;
        }
        result = failedStepResult(step, error);
      }
      result = classifyWorkspaceStepResult(
        result,
        step,
        blockedFailuresByFixture.get(item.fixture),
      );
      // Failure output is only for exact rule matching. Do not persist plugin logs in report artifacts.
      const profileResult = { ...result };
      delete profileResult.failureOutput;
      profiles.push({
        fixture: item.fixture,
        entrypoint: item.entrypoint,
        packagePath: item.packagePath,
        status: item.status,
        ...profileResult,
      });
      await writeExecutionProfile(profileId, profiles);
      if (result.exitCode !== 0) {
        const failure = `${step.kind} failed with exit code ${result.exitCode}: ${step.command}`;
        if (!args.continueOnError) {
          throw new Error(failure);
        }
        failures.push(failure);
      }
    }
  }
  if (failures.length > 0) {
    console.warn(`workspace execution completed with ${failures.length} failed step(s)`);
  }
}

function failedStepResult(step, error) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    kind: step.kind,
    command: step.command,
    cwd: step.cwd,
    artifactPath: step.artifactPath ?? null,
    exitCode: 1,
    wallMs: 0,
    peakRssMb: 0,
    peakCpuPercent: 0,
    cpuMsEstimate: 0,
    error: message,
    failureOutput: message,
  };
}

export function classifyWorkspaceStepResult(result, step, blockedFailures = []) {
  if (result.exitCode === 0 || result.timedOut) {
    return result;
  }
  const failureOutput = String(result.failureOutput ?? result.error ?? "");
  const blockedFailure = blockedFailures.find(
    (rule) =>
      rule.seam === step.kind &&
      Number.isInteger(rule.exitCode) &&
      rule.exitCode === result.exitCode &&
      typeof rule.outputPattern === "string" &&
      failureOutput.includes(rule.errorIncludes) &&
      new RegExp(rule.outputPattern, "u").test(failureOutput),
  );
  if (!blockedFailure) {
    return result;
  }
  return {
    ...result,
    exitCode: 0,
    rawExitCode: result.rawExitCode ?? result.exitCode,
    blockedBy: blockedFailure.id,
    blockedReason: blockedFailure.reason,
  };
}

function parseArgs(argv) {
  const args = {
    allowEmpty: false,
    continueOnError: false,
    dryRun: false,
    fixture: null,
    fixtureSet: null,
    entrypoint: null,
    openclawPath: undefined,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run") {
      args.dryRun = true;
      continue;
    }
    if (arg === "--allow-empty") {
      args.allowEmpty = true;
      continue;
    }
    if (arg === "--continue-on-error") {
      args.continueOnError = true;
      continue;
    }
    if (arg === "--fixture") {
      args.fixture = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--fixture-set") {
      args.fixtureSet = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--entrypoint") {
      args.entrypoint = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--openclaw") {
      args.openclawPath = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--no-openclaw") {
      args.openclawPath = false;
    }
  }

  return args;
}

export function selectWorkspaceSteps(plan, args) {
  const selected = [];
  const fixtureIds = args.fixtureIds ?? (args.fixture ? new Set([args.fixture]) : null);
  for (const fixture of plan.fixtures) {
    if (fixtureIds && !fixtureIds.has(fixture.id)) {
      continue;
    }
    for (const entrypoint of fixture.entrypoints) {
      if (args.entrypoint && entrypoint.id !== args.entrypoint) {
        continue;
      }
      if (!args.dryRun && !args.entrypoint && entrypoint.status === "missing") {
        continue;
      }
      selected.push({
        fixture: fixture.id,
        entrypoint: entrypoint.id,
        packagePath: entrypoint.packagePath,
        status: entrypoint.status,
        steps: entrypoint.steps,
      });
    }
  }
  return selected;
}

export function validateExecutionRequest({
  args,
  selected,
  env = process.env,
  fixtureExists = true,
}) {
  const errors = validateExecutionScope({ args, env, fixtureExists });
  if (selected.length === 0 && !args.allowEmpty) {
    errors.push("workspace execution selected no entrypoints");
  }
  return errors;
}

function validateExecutionScope({ args, env = process.env, fixtureExists = true }) {
  const errors = [];
  if (!args.fixture && !args.fixtureSet) {
    errors.push(
      "workspace execution requires --fixture or --fixture-set to keep opt-in scope narrow",
    );
  }
  if (args.fixture && args.fixtureSet) {
    errors.push("workspace execution accepts only one of --fixture or --fixture-set");
  }
  if (args.fixture && !fixtureExists) {
    errors.push(`workspace execution selected unknown fixture: ${args.fixture}`);
  }
  if (!args.dryRun && env.CRABPOT_EXECUTE_ISOLATED !== "1") {
    errors.push("workspace execution requires CRABPOT_EXECUTE_ISOLATED=1 unless --dry-run is used");
  }
  return errors;
}

async function resolveSelectedFixtureIds(plan, args) {
  if (args.fixtureSet) {
    const resolved = await resolveFixtureSet({
      allowEmpty: args.allowEmpty,
      fixtureSet: args.fixtureSet,
      openclawPath: args.openclawPath,
      plan,
    });
    return new Set(resolved.fixtures.map((fixture) => fixture.id));
  }
  return args.fixture ? new Set([args.fixture]) : new Set();
}

export async function runStep(step, lockedNpm) {
  const operation = parsePortableStep(step);
  if (lockedNpm && step.kind === "link-openclaw") {
    const result = await measureProcessStep(step, operation);
    if (result.exitCode === 0) lockedNpm.hostSpecifier = operation.args.at(-1);
    else lockedNpm.hostLinkFailed = true;
    return result;
  }
  if (lockedNpm && step.kind === "install") {
    if (lockedNpm.hostLinkFailed) {
      throw new Error("Frozen npm fixture requires the planned OpenClaw host link");
    }
    const workspace = repoPath(step.cwd);
    await prepareLockedNpmInstall(workspace, repoPath(lockedNpm.fixture.path), lockedNpm.fixture.package);
    const result = await measureProcessStep(step, operation);
    if (result.exitCode === 0) {
      await finishLockedNpmInstall(workspace, lockedNpm.fixture.package, lockedNpm.hostSpecifier);
      lockedNpm.ready = true;
    }
    return result;
  }
  if (lockedNpm && ["audit", "capture", "synthetic-probe"].includes(step.kind) && !lockedNpm.ready) {
    throw new Error("Frozen npm fixture installation did not complete");
  }
  if (operation.type === "copy-workspace") {
    return measureLocalStep(step, async () => {
      await rm(repoPath(operation.destination), { force: true, recursive: true });
      await mkdir(path.dirname(repoPath(operation.destination)), { recursive: true });
      await cp(repoPath(operation.source), repoPath(operation.destination), {
        force: true,
        recursive: true,
        verbatimSymlinks: true,
      });
    });
  }
  if (operation.type === "mkdir") {
    return measureLocalStep(step, () => mkdir(repoPath(operation.path), { recursive: true }));
  }
  if (operation.type === "audit") {
    return measureProcessStep(step, {
      args: operation.args,
      captureStdoutPath: path.join(repoPath(step.cwd), operation.outputPath),
      command: operation.command,
      env: operation.env,
      ignoreExitCode: true,
    });
  }
  return measureProcessStep(step, operation);
}

export function parsePortableStep(step) {
  const copyMatch = step.command.match(
    /^mkdir -p (?<workspace>\S+) && rsync -a --delete (?<source>\S+)\/ (?<destination>\S+)\/$/,
  );
  if (step.kind === "prepare" && copyMatch?.groups) {
    return {
      destination: copyMatch.groups.destination,
      source: copyMatch.groups.source,
      type: "copy-workspace",
    };
  }

  const mkdirMatch = step.command.match(/^mkdir -p (?<path>\S+)$/);
  if (step.kind === "prepare-artifacts" && mkdirMatch?.groups) {
    return {
      path: mkdirMatch.groups.path,
      type: "mkdir",
    };
  }

  const auditMatch = step.command.match(
    /^(?<command>\S+) audit(?<locked> --prefix \.crabpot-npm --package-lock-only --omit=dev)? --json > (?<outputPath>\S+) \|\| true$/,
  );
  if (step.kind === "audit" && auditMatch?.groups) {
    return {
      args: [
        "audit",
        ...(auditMatch.groups.locked ? ["--prefix", lockedNpmDirectory, "--package-lock-only", "--omit=dev"] : []),
        "--json",
      ],
      command: auditMatch.groups.command,
      env: {},
      outputPath: auditMatch.groups.outputPath,
      type: "audit",
    };
  }

  const { args, command, env } = parseCommandInvocation(step.command);
  return {
    args,
    command,
    env,
    type: "process",
  };
}

export function parseCommandInvocation(commandText) {
  const tokens = tokenizeCommand(commandText);
  const env = {};
  while (tokens[0] && !tokens[0].quoted && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[0].value)) {
    const token = tokens.shift();
    const separator = token.value.indexOf("=");
    env[token.value.slice(0, separator)] = token.value.slice(separator + 1);
  }
  const command = tokens.shift()?.value;
  return {
    args: tokens.map((token) => token.value),
    command,
    env,
  };
}

function tokenizeCommand(commandText) {
  const tokens = [];
  const matcher =
    /([A-Za-z_][A-Za-z0-9_]*=(?:"[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'))|"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|(\S+)/g;
  for (const match of commandText.matchAll(matcher)) {
    const quoted = match[1] === undefined && (match[2] !== undefined || match[3] !== undefined);
    const value = normalizeToken(
      (match[1] ?? match[2] ?? match[3] ?? match[4]).replaceAll('\\"', '"').replaceAll("\\'", "'"),
    );
    tokens.push({ quoted, value });
  }
  return tokens;
}

function normalizeToken(token) {
  const assignment = token.match(/^([^=]+)="([^"]*)"$/);
  return assignment ? `${assignment[1]}=${assignment[2]}` : token;
}

async function measureLocalStep(step, callback) {
  const start = performance.now();
  await callback();
  return {
    kind: step.kind,
    command: step.command,
    cwd: step.cwd,
    artifactPath: step.artifactPath ?? null,
    exitCode: 0,
    wallMs: Math.round(performance.now() - start),
    peakRssMb: 0,
    peakCpuPercent: 0,
    cpuMsEstimate: 0,
  };
}

function measureProcessStep(step, operation) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const timeoutMs = readWorkspaceStepTimeoutMs();
    let timedOut = false;
    let forceKillTimer;
    let terminateTimer;
    let child;
    let peakRssKb = 0;
    let peakCpuPercent = 0;
    const cpuSamples = [];
    let pollInFlight = false;
    const env = executionEnvForStep(step, operation.env);
    mkdirSync(env.HOME, { recursive: true });
    mkdirSync(env.XDG_CONFIG_HOME, { recursive: true });
    mkdirSync(env.OPENCLAW_HOME, { recursive: true });
    let capturedStdout;
    let capturedStdoutError;
    let capturedStdoutFinished;
    const stopForCaptureError = (error) => {
      capturedStdoutError ??= error;
      if (!child) {
        return;
      }
      child.stdout.unpipe();
      child.stdout.resume();
      forceKillTimer ??= terminateProcessGroup(child);
    };
    if (operation.captureStdoutPath) {
      mkdirSync(path.dirname(operation.captureStdoutPath), { recursive: true });
      capturedStdout = createWriteStream(operation.captureStdoutPath);
      capturedStdoutFinished = finished(capturedStdout).catch(stopForCaptureError);
    }
    child = spawn(portableCommand(operation.command), operation.args, {
      cwd: path.join(repoRoot, step.cwd),
      detached: process.platform !== "win32",
      env,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    if (timeoutMs > 0) {
      terminateTimer = setTimeout(() => {
        timedOut = true;
        forceKillTimer = terminateProcessGroup(child);
      }, timeoutMs);
      terminateTimer.unref?.();
    }
    let failureOutput = "";
    const recordFailureOutput = (chunk) => {
      failureOutput = `${failureOutput}${chunk.toString("utf8")}`.slice(-MAX_FAILURE_OUTPUT_CHARS);
    };
    child.stdout
      .pipe(outputCaptureTransform(recordFailureOutput))
      .pipe(capturedStdout ?? process.stdout, { end: Boolean(capturedStdout) });
    if (capturedStdoutError) {
      stopForCaptureError(capturedStdoutError);
    }
    child.stderr
      .pipe(outputCaptureTransform(recordFailureOutput))
      .pipe(process.stderr, { end: false });
    const recordStats = (stats) => {
      peakRssKb = Math.max(peakRssKb, stats.rssKb);
      peakCpuPercent = Math.max(peakCpuPercent, stats.cpuPercent);
      if (stats.cpuPercent > 0) {
        cpuSamples.push(stats.cpuPercent);
      }
    };
    const poll = setInterval(() => {
      if (pollInFlight) {
        return;
      }
      pollInFlight = true;
      readProcessStats(child.pid)
        .then(recordStats)
        .finally(() => {
          pollInFlight = false;
        });
    }, 100);
    child.on("close", async (code) => {
      clearInterval(poll);
      clearTimeout(terminateTimer);
      clearTimeout(forceKillTimer);
      const finalStats = await readProcessStats(child.pid);
      peakRssKb = Math.max(peakRssKb, finalStats.rssKb);
      peakCpuPercent = Math.max(peakCpuPercent, finalStats.cpuPercent);
      if (finalStats.cpuPercent > 0) {
        cpuSamples.push(finalStats.cpuPercent);
      }
      const wallMs = Math.round(performance.now() - start);
      const averageCpuPercent =
        cpuSamples.length > 0
          ? cpuSamples.reduce((sum, value) => sum + value, 0) / cpuSamples.length
          : 0;
      if (capturedStdoutFinished) {
        await capturedStdoutFinished;
      }
      if (capturedStdoutError) {
        reject(capturedStdoutError);
        return;
      }
      const exitCode = timedOut ? 124 : (code ?? 1);
      const reportedExitCode = operation.ignoreExitCode ? 0 : exitCode;
      resolve({
        kind: step.kind,
        command: step.command,
        cwd: step.cwd,
        artifactPath: step.artifactPath ?? null,
        exitCode: reportedExitCode,
        rawExitCode: operation.ignoreExitCode ? exitCode : undefined,
        failureOutput: reportedExitCode === 0 ? undefined : failureOutput,
        timeoutMs: timeoutMs > 0 ? timeoutMs : undefined,
        timedOut,
        wallMs,
        peakRssMb: Math.round((peakRssKb / 1024) * 10) / 10,
        peakCpuPercent: Math.round(peakCpuPercent * 10) / 10,
        cpuMsEstimate: Math.round((wallMs * averageCpuPercent) / 100),
      });
    });
    child.on("error", (error) => {
      clearInterval(poll);
      clearTimeout(terminateTimer);
      clearTimeout(forceKillTimer);
      reject(error);
    });
  });
}

function outputCaptureTransform(record) {
  return new Transform({
    transform(chunk, _encoding, callback) {
      record(chunk);
      callback(null, chunk);
    },
  });
}

export function readWorkspaceStepTimeoutMs(env = process.env) {
  const raw = env.CRABPOT_WORKSPACE_STEP_TIMEOUT_MS;
  if (!raw) {
    return 0;
  }
  if (!/^[1-9][0-9]*$/u.test(raw)) {
    throw new Error("CRABPOT_WORKSPACE_STEP_TIMEOUT_MS must be a positive integer");
  }
  return Number(raw);
}

function terminateProcessGroup(child) {
  if (!child.pid) {
    return undefined;
  }
  const signal = "SIGTERM";
  try {
    if (process.platform === "win32") {
      child.kill(signal);
    } else {
      process.kill(-child.pid, signal);
    }
  } catch {
    // The process may have exited between the timeout firing and the signal.
  }
  const killTimer = setTimeout(() => {
    try {
      if (process.platform === "win32") {
        child.kill("SIGKILL");
      } else {
        process.kill(-child.pid, "SIGKILL");
      }
    } catch {
      // Already gone.
    }
  }, 5_000);
  killTimer.unref?.();
  return killTimer;
}

export function executionEnvForStep(step, operationEnv = {}) {
  const home = path.join(repoRoot, ".crabpot", "home", fixtureIdForStep(step));
  return {
    ...process.env,
    ...operationEnv,
    CRABPOT_EXECUTE_ISOLATED: "1",
    HOME: home,
    USERPROFILE: home,
    XDG_CONFIG_HOME: path.join(home, ".config"),
    OPENCLAW_HOME: path.join(home, ".openclaw"),
  };
}

function fixtureIdForStep(step) {
  const cwd = String(step.cwd ?? "").replaceAll("\\", "/");
  const match = cwd.match(/(?:^|\/)\.crabpot\/workspaces\/([^/]+)/);
  return match?.[1] ?? "default";
}

function repoPath(relativePath) {
  return path.join(repoRoot, relativePath);
}

async function writeExecutionProfile(fixtureId, steps) {
  const jsonPath = path.join(repoRoot, ".crabpot", "results", fixtureId, "execution-profile.json");
  const profile = {
    generatedAt: "deterministic",
    fixture: fixtureId,
    summary: {
      stepCount: steps.length,
      failCount: steps.filter((step) => step.exitCode !== 0).length,
      blockedCount: steps.filter((step) => step.blockedBy).length,
      totalWallMs: steps.reduce((sum, step) => sum + step.wallMs, 0),
      maxPeakRssMb: Math.max(0, ...steps.map((step) => step.peakRssMb)),
      maxCpuMsEstimate: Math.max(0, ...steps.map((step) => step.cpuMsEstimate)),
    },
    steps,
  };
  await mkdir(path.dirname(jsonPath), { recursive: true });
  await writeFile(jsonPath, `${JSON.stringify(profile, null, 2)}\n`, "utf8");
}

async function readProcessStats(pid) {
  if (!pid || process.platform === "win32") {
    return { rssKb: 0, cpuPercent: 0 };
  }
  return new Promise((resolve) => {
    const ps = spawn("ps", ["-o", "rss=", "-o", "%cpu=", "-p", String(pid)], {
      stdio: ["ignore", "pipe", "ignore"],
    });
    const chunks = [];
    ps.stdout.on("data", (chunk) => chunks.push(chunk));
    ps.on("error", () => resolve({ rssKb: 0, cpuPercent: 0 }));
    ps.on("exit", () => {
      const [rssRaw, cpuRaw] = Buffer.concat(chunks).toString("utf8").trim().split(/\s+/);
      const rssKb = Number.parseInt(rssRaw, 10);
      const cpuPercent = Number.parseFloat(cpuRaw);
      resolve({
        rssKb: Number.isFinite(rssKb) ? rssKb : 0,
        cpuPercent: Number.isFinite(cpuPercent) ? cpuPercent : 0,
      });
    });
  });
}
