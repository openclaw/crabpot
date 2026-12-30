#!/usr/bin/env node
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseReportArgs } from "./report-cli-args.mjs";
import { readInspectionSnapshot } from "./inspection-snapshot.mjs";
import { readConfiguredManifest, repoRoot } from "./manifest-lib.mjs";
import { loadPluginInspectorPublicApi } from "./plugin-inspector-source.mjs";

const pluginInspector = await loadPluginInspectorPublicApi();

export const defaultWorkspacePlanJsonPath = path.join(repoRoot, "reports/crabpot-workspace-plan.json");
export const defaultWorkspacePlanMarkdownPath = path.join(repoRoot, "reports/crabpot-workspace-plan.md");

const crabpotWorkspacePlanOptions = {
  captureScript: "../../../scripts/run-cold-import-capture.mjs",
  defaultTargetOpenClawWorkspacePath: "../../../openclaw",
  optInEnv: "CRABPOT_EXECUTE_ISOLATED=1",
  resultsRoot: ".crabpot/results",
  rootDir: repoRoot,
  syntheticProbeScript: "../../../scripts/synthetic-probes.mjs",
  workspaceRoot: ".crabpot/workspaces",
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runReportCommand();
}

export async function runReportCommand(argv = process.argv.slice(2), options = {}) {
  const parsedArgs = parseReportArgs(argv);
  const plan = await buildWorkspacePlan({ openclawPath: parsedArgs.openclawPath, ...options });
  const errors = validateWorkspacePlan(plan);

  if (parsedArgs.write) {
    await writeWorkspacePlan(plan);
  }

  if (parsedArgs.json) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(
      `workspace plan: ${plan.summary.entrypointCount} entrypoints, ${plan.summary.installStepCount} installs, ${plan.summary.auditStepCount} audits, ${plan.summary.buildStepCount} builds, ${plan.summary.captureStepCount} captures, ${plan.summary.syntheticProbeStepCount} synthetic probes, ${plan.summary.artifactStepCount} artifact dirs`,
    );
  }

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
  return plan;
}

export async function buildWorkspacePlan(options = {}) {
  // Reuse a profiler's compatibility inspection instead of repeating it.
  const snapshot = options.report ? null : readInspectionSnapshot({ openclawPath: options.openclawPath });
  if (snapshot) options = { ...options, report: snapshot.inspected };
  const config = options.report
    ? undefined
    : options.config ?? {
        ...(await readConfiguredManifest()),
        rootDir: repoRoot,
      };
  const plan = await pluginInspector.buildFixtureSetWorkspacePlan({
    ...crabpotWorkspacePlanOptions,
    ...options,
    config,
    rootDir: options.rootDir ?? repoRoot,
  });
  return normalizeWorkspaceInstallSteps(plan);
}

export function validateWorkspacePlan(plan) {
  return pluginInspector.validateFixtureSetWorkspacePlan(plan, crabpotWorkspacePlanOptions);
}

export async function writeWorkspacePlan(plan, options = {}) {
  return pluginInspector.writeFixtureSetWorkspacePlan(plan, {
    jsonPath: options.jsonPath ?? defaultWorkspacePlanJsonPath,
    markdownPath: options.markdownPath ?? defaultWorkspacePlanMarkdownPath,
    title: options.title ?? "Crabpot Isolated Workspace Plan",
  });
}

export function renderWorkspacePlanMarkdown(plan, options = {}) {
  return pluginInspector.renderFixtureSetWorkspacePlanMarkdown(plan, {
    ...options,
    title: options.title ?? "Crabpot Isolated Workspace Plan",
  });
}

export function normalizeWorkspaceInstallSteps(plan) {
  return {
    ...plan,
    fixtures: (plan.fixtures ?? []).map((fixture) => ({
      ...fixture,
      entrypoints: (fixture.entrypoints ?? []).map((entrypoint) => ({
        ...entrypoint,
        ...(outsideWorkspace(entrypoint) ? { lockfile: null } : {}),
        steps: (entrypoint.steps ?? []).map(normalizeWorkspaceStep),
      })),
    })),
  };
}

// The prepare step copies only the selected package, never a parent shim lock.
function outsideWorkspace({ lockfile, packagePath }) {
  if (!lockfile || !packagePath) return false;
  const directory = (file) => path.posix.dirname(file.replaceAll("\\", "/"));
  return directory(lockfile) !== directory(packagePath);
}

function normalizeWorkspaceStep(step) {
  if (step.kind !== "install" || step.command !== "npm install --ignore-scripts") {
    return step;
  }

  return {
    ...step,
    command: "npm install --ignore-scripts --legacy-peer-deps",
    reason: `${step.reason}; allow peer-range drift in isolated compatibility probes`,
  };
}
