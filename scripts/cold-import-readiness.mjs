#!/usr/bin/env node
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseReportArgs } from "./report-cli-args.mjs";
import { readInspectionSnapshot } from "./inspection-snapshot.mjs";
import { readConfiguredManifest, repoRoot } from "./manifest-lib.mjs";
import { loadPluginInspectorPublicApi } from "./plugin-inspector-source.mjs";

const pluginInspector = await loadPluginInspectorPublicApi();

export const defaultColdImportJsonPath = path.join(repoRoot, "reports/crabpot-cold-import.json");
export const defaultColdImportMarkdownPath = path.join(repoRoot, "reports/crabpot-cold-import.md");

export const validateColdImportReadiness = pluginInspector.validateColdImportReadiness;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runReportCommand();
}

export async function runReportCommand(argv = process.argv.slice(2), options = {}) {
  const parsedArgs = parseReportArgs(argv);
  const readiness = await buildColdImportReadiness({ openclawPath: parsedArgs.openclawPath, ...options });
  const errors = validateColdImportReadiness(readiness);

  if (parsedArgs.write) {
    await writeColdImportReadiness(readiness);
  }

  if (parsedArgs.json) {
    console.log(JSON.stringify(readiness, null, 2));
  } else {
    console.log(
      `cold import readiness: ${readiness.summary.entrypointCount} entrypoints, ${readiness.summary.readyCount} ready, ${readiness.summary.blockedCount} blocked`,
    );
  }

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
  return readiness;
}

export async function buildColdImportReadiness(options = {}) {
  // Reuse a profiler's compatibility inspection instead of repeating it.
  const snapshot = options.report ? null : readInspectionSnapshot({ openclawPath: options.openclawPath });
  if (snapshot) options = { ...options, report: snapshot.inspected };
  const config = options.report
    ? undefined
    : {
        ...(await readConfiguredManifest()),
        rootDir: repoRoot,
      };
  return pluginInspector.buildFixtureSetColdImportReadiness({
    ...options,
    config,
    rootDir: options.rootDir ?? repoRoot,
  });
}

export async function writeColdImportReadiness(readiness, options = {}) {
  return pluginInspector.writeFixtureSetColdImportReadiness(readiness, {
    jsonPath: options.jsonPath ?? defaultColdImportJsonPath,
    markdownPath: options.markdownPath ?? defaultColdImportMarkdownPath,
    title: options.title ?? "Crabpot Cold Import Readiness",
  });
}

export function renderColdImportReadinessMarkdown(readiness, options = {}) {
  return pluginInspector.renderFixtureSetColdImportReadinessMarkdown(readiness, {
    ...options,
    title: options.title ?? "Crabpot Cold Import Readiness",
  });
}
