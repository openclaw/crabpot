#!/usr/bin/env node
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { formatSampledMetric } from "./profile-metrics.mjs";
import { readOptionValue } from "./cli-args.mjs";
import { inspectionSnapshotEnv, readInspectionSnapshot } from "./inspection-snapshot.mjs";
import { repoRoot } from "./manifest-lib.mjs";
import { loadPluginInspectorPublicApi } from "./plugin-inspector-source.mjs";
import { buildReportFromInspection } from "./report-lib.mjs";
import { profileCommandRuns, profileCommands } from "./runtime-profile-plan.mjs";
import { staticStepTimeoutMs, boundedNodeOptions } from "./static-step.mjs";

export const defaultProfileJsonPath = path.join(repoRoot, "reports/crabpot-runtime-profile.json");
export const defaultProfileMarkdownPath = path.join(repoRoot, "reports/crabpot-runtime-profile.md");

const pluginInspector = await loadPluginInspectorPublicApi();

const crabpotRuntimeProfileOptions = {
  commands: profileCommands,
  jsonPath: defaultProfileJsonPath,
  markdownPath: defaultProfileMarkdownPath,
  reportTitle: "Crabpot Runtime Profile",
  rootDir: repoRoot,
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const profile = await buildRuntimeProfile({
    openclawPath: args.openclawPath,
    runs: args.runs,
  });
  const errors = validateRuntimeProfile(profile);

  if (args.write) {
    await writeRuntimeProfile(profile);
  }

  if (args.json) {
    process.stdout.write(`${JSON.stringify(profile, null, 2)}\n`);
  } else {
    console.log(
      `runtime profile: ${profile.summary.commandCount} commands, p50 ${profile.summary.p50WallMs}ms, command p95 ${profile.summary.p95WallMs}ms, max RSS ${formatSampledMetric(profile.summary.maxPeakRssMb, profile.summary.rssSampleCount)}`,
    );
  }

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
}

function parseArgs(argv) {
  const args = {
    json: false,
    openclawPath: undefined,
    runs: 1,
    write: true,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--check") {
      args.write = false;
      continue;
    }
    if (arg === "--json") {
      args.json = true;
      continue;
    }
    if (arg === "--openclaw") {
      args.openclawPath = readOptionValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--no-openclaw") {
      args.openclawPath = false;
      continue;
    }
    if (arg === "--runs") {
      args.runs = Number.parseInt(readOptionValue(argv, index, arg), 10);
      index += 1;
      continue;
    }
    if (arg === "--write") {
      args.write = true;
    }
  }

  if (!Number.isInteger(args.runs) || args.runs < 1 || args.runs > 10) {
    throw new Error("--runs must be an integer between 1 and 10");
  }

  return args;
}

export async function buildRuntimeProfile(options = {}) {
  const timeoutMs = options.timeoutMs ?? staticStepTimeoutMs();
  const runs = options.runs ?? 1;
  const commands = options.commands ?? crabpotRuntimeProfileOptions.commands;
  // The compatibility inspection is measured once and shared through a
  // snapshot, so producer samples report their own cost instead of each
  // repeating the whole-corpus inspection.
  const snapshotDir = mkdtempSync(path.join(os.tmpdir(), "crabpot-profile-inspection-"));
  const snapshotPath = path.join(snapshotDir, "inspection.json");
  try {
    const env = {
      CRABPOT_REPORT_GENERATED_AT: "deterministic",
      ...options.env,
      NODE_OPTIONS: boundedNodeOptions(options.env?.NODE_OPTIONS),
    };
    const profiles = [];
    for (const command of commands) {
      const shared = command.writesInspectionSnapshot || command.readsInspectionSnapshot;
      profiles.push(await pluginInspector.buildRuntimeProfile({
        ...crabpotRuntimeProfileOptions,
        ...options,
        commands: [shared ? { ...command, env: { ...command.env, [inspectionSnapshotEnv]: snapshotPath } } : command],
        runs: profileCommandRuns(command, runs),
        timeoutMs,
        env,
        report: options.report ?? { fixtures: [] },
        inspection: options.inspection ?? { inspections: [] },
        rootDir: options.rootDir ?? crabpotRuntimeProfileOptions.rootDir,
      }));
    }
    const report = options.report ?? (await snapshotReport(snapshotPath, options));
    return mergeRuntimeProfiles(profiles, {
      runs,
      report,
      inspection: options.inspection ?? { inspections: report.fixtures ?? [] },
      buildRuntimeProfile: pluginInspector.buildRuntimeProfile,
    });
  } finally {
    rmSync(snapshotDir, { recursive: true, force: true });
  }
}

async function snapshotReport(snapshotPath, options) {
  let input;
  try {
    input = readInspectionSnapshot({ openclawPath: options.openclawPath }, { [inspectionSnapshotEnv]: snapshotPath });
  } catch {
    // A failed inspection sample is already recorded with its exit code.
    return { fixtures: [] };
  }
  return input ? buildReportFromInspection(input) : { fixtures: [] };
}

/** Combine per-command profiles (each with its own sample count) into one artifact. */
export async function mergeRuntimeProfiles(profiles, { runs, report, inspection, buildRuntimeProfile }) {
  // Let the Inspector summarize the target and fixture surface from the shared report.
  const context = await buildRuntimeProfile({ commands: [], runs: 1, report, inspection });
  const commands = profiles.flatMap((profile) => profile.commands);
  return {
    ...context,
    generatedAt: profiles[0]?.generatedAt ?? context.generatedAt,
    runs,
    platform: profiles[0]?.platform ?? context.platform,
    summary: summarizeProfile(commands),
    groups: summarizeCommandGroups(commands),
    commands,
  };
}

// Mirrors plugin-inspector's runtime-profile summary for commands sampled at
// different counts; keep field names in step with its renderer and diff.
function percentile(sortedValues, percentileValue) {
  if (sortedValues.length === 0) return 0;
  return sortedValues[Math.min(sortedValues.length - 1, Math.ceil(sortedValues.length * percentileValue) - 1)];
}

function sortedMetric(samples, field) {
  return samples.map((sample) => sample[field]).sort((left, right) => left - right);
}

function sampleTotal(commands, field, fallback = () => 0) {
  return commands.reduce((sum, command) => sum + (command[field] ?? fallback(command)), 0);
}

function summarizeProfile(commands) {
  const wallTimes = commands.map((command) => command.wallMs.median).sort((left, right) => left - right);
  const max = (field) => Math.max(0, ...commands.map((command) => command[field].max));
  return {
    commandCount: commands.length,
    sampleCount: commands.reduce((sum, command) => sum + (command.samples?.length ?? 0), 0),
    rssSampleCount: sampleTotal(commands, "rssSampleCount", (command) => (command.peakRssMb?.max > 0 ? 1 : 0)),
    cpuSampleCount: sampleTotal(commands, "cpuSampleCount"),
    wallTimeBasis: "command-median-p95",
    p50WallMs: percentile(wallTimes, 0.5),
    p95WallMs: percentile(wallTimes, 0.95),
    maxPeakRssMb: max("peakRssMb"),
    maxRssDeltaMb: max("rssDeltaMb"),
    maxCpuMsEstimate: max("cpuMsEstimate"),
    maxHarnessHeapDeltaMb: max("harnessHeapDeltaMb"),
  };
}

function summarizeCommandGroups(commands) {
  const groups = Map.groupBy(commands, (command) => command.category ?? "uncategorized");
  return [...groups.entries()].map(([category, categoryCommands]) => {
    const samples = categoryCommands.flatMap((command) => command.samples);
    return {
      category,
      commandCount: categoryCommands.length,
      p50WallMs: percentile(sortedMetric(samples, "wallMs"), 0.5),
      p95WallMs: percentile(sortedMetric(samples, "wallMs"), 0.95),
      maxPeakRssMb: sortedMetric(samples, "peakRssMb").at(-1) ?? 0,
      maxCpuMsEstimate: sortedMetric(samples, "cpuMsEstimate").at(-1) ?? 0,
      rssSampleCount: sampleTotal(categoryCommands, "rssSampleCount", (command) => (command.peakRssMb?.max > 0 ? 1 : 0)),
      cpuSampleCount: sampleTotal(categoryCommands, "cpuSampleCount"),
      commands: categoryCommands.map((command) => command.id),
    };
  });
}

export function validateRuntimeProfile(profile) {
  return pluginInspector.validateRuntimeProfile(profile);
}

export async function writeRuntimeProfile(profile, options = {}) {
  return pluginInspector.writeRuntimeProfile(profile, {
    ...crabpotRuntimeProfileOptions,
    ...options,
    rootDir: options.rootDir ?? crabpotRuntimeProfileOptions.rootDir,
  });
}
