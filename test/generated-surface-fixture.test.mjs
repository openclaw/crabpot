import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, writeFileSync } from "node:fs";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { buildGeneratedSurfaceReport } from "../scripts/check-generated-surface-fixture.mjs";

test("generated surface fixture verifies target OpenClaw surface", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "crabpot-generated-surface-"));
  const openclawRoot = path.join(tempDir, "openclaw");
  const pluginRoot = path.join(tempDir, "generated-plugin");
  await mkdir(path.join(openclawRoot, "src/plugins/compat"), { recursive: true });

  await writeFile(
    path.join(openclawRoot, "package.json"),
    JSON.stringify(
      {
        name: "openclaw",
        exports: {
          "./plugin-sdk": "./dist/plugin-sdk/index.js",
          "./plugin-sdk/runtime": "./dist/plugin-sdk/runtime.js",
        },
      },
      null,
      2,
    ),
  );
  await writeFile(
    path.join(openclawRoot, "src/plugins/compat/registry.ts"),
    'export const records = [{ code: "fixture-record", status: "active" }];\n',
  );
  await writeFile(
    path.join(openclawRoot, "src/plugins/hook-types.ts"),
    'export const PLUGIN_HOOK_NAMES = ["before_tool_call", "llm_input"] as const;\n',
  );
  await writeFile(
    path.join(openclawRoot, "src/plugins/api-builder.ts"),
    "export function buildPluginApi() { return { registerTool() {}, registerService() {} }; }\n",
  );
  await writeFile(
    path.join(openclawRoot, "src/plugins/types.ts"),
    [
      "export type OpenClawPluginApi = {",
      "  registerTool: (tool: unknown) => void;",
      "  onConversationBindingResolved: (handler: () => void) => void;",
      "  on: (name: string, handler: () => void) => void;",
      "};",
      "",
    ].join("\n"),
  );
  await writeFile(
    path.join(openclawRoot, "src/plugins/captured-registration.ts"),
    "export const captured = { registerTool() {}, registerService() {} };\n",
  );
  await writeFile(
    path.join(openclawRoot, "src/plugins/manifest.ts"),
    "export type PluginManifest = {\n  id: string;\n  contracts?: PluginManifestContracts;\n};\nexport type PluginManifestContracts = {\n  tools?: string[];\n  speechProviders?: string[];\n};\n",
  );

  try {
    const report = await buildGeneratedSurfaceReport({
      openclawPath: openclawRoot,
      pluginRoot,
    });

    assert.equal(report.status, "pass", report.errors.join("\n"));
    assert.deepEqual(report.expected.hooks, ["before_tool_call", "llm_input"]);
    assert.deepEqual(report.expected.registrars, ["registerService", "registerTool"]);
    assert.deepEqual(report.expected.directCallbacks, ["onConversationBindingResolved"]);
    assert.deepEqual(report.expected.sdkExports, ["openclaw/plugin-sdk", "openclaw/plugin-sdk/runtime"]);
    assert.deepEqual(report.expected.manifestContracts, ["speechProviders", "tools"]);
    assert.deepEqual(report.observed.static.sdkImports, report.expected.sdkExports);
    const sdkSource = await readFile(path.join(pluginRoot, "src/generated-sdk-imports.ts"), "utf8");
    assert.match(sdkSource, /import \* as sdk0 from "openclaw\/plugin-sdk"/);
    assert.doesNotMatch(sdkSource, /import type/);
    assert.equal(report.summary.missingStaticCount, 0);
    assert.equal(report.summary.missingRuntimeCount, 0);
    const inspectorReport = JSON.parse(await readFile(path.join(pluginRoot, "reports/plugin-inspector-report.json"), "utf8"));
    const inventory = inspectorReport.sdkUsage ?? inspectorReport.fixtures[0]?.sdkUsage;
    assert.equal(inventory?.schemaVersion, 1);
    assert.equal(inventory.status, "complete");
    const keys = new Set(inventory.entries.map(entry => entry.key));
    for (const key of [
      "sdk-module:openclaw/plugin-sdk",
      "sdk-module:openclaw/plugin-sdk/runtime",
      "api-member:api.registerTool",
      "api-member:api.registerService",
      "hook:hook.before_tool_call",
      "hook:hook.llm_input",
    ]) assert.ok(keys.has(key), `Generated SDK surface missing from actual inventory: ${key}`);
    const previousBin = process.env.CRABPOT_PLUGIN_INSPECTOR_BIN;
    const previousTimeout = process.env.CRABPOT_PLUGIN_INSPECTOR_TIMEOUT_MS;
    process.env.CRABPOT_PLUGIN_INSPECTOR_BIN = writeHangCommand(tempDir);
    process.env.CRABPOT_PLUGIN_INSPECTOR_TIMEOUT_MS = "250";
    try {
      const failed = await buildGeneratedSurfaceReport({ openclawPath: openclawRoot, pluginRoot });
      assert.equal(failed.status, "fail");
      assert.ok(failed.errors.includes("plugin-inspector static timed out after 250ms"));
      assert.ok(failed.errors.includes("plugin-inspector runtime timed out after 250ms"));
    } finally {
      if (previousBin === undefined) delete process.env.CRABPOT_PLUGIN_INSPECTOR_BIN;
      else process.env.CRABPOT_PLUGIN_INSPECTOR_BIN = previousBin;
      if (previousTimeout === undefined) delete process.env.CRABPOT_PLUGIN_INSPECTOR_TIMEOUT_MS;
      else process.env.CRABPOT_PLUGIN_INSPECTOR_TIMEOUT_MS = previousTimeout;
    }
  } finally {
    await rm(tempDir, { recursive: true, force: true, maxRetries: 3 });
  }
});

test("generated surface fixture refuses plugin roots outside .crabpot", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/check-generated-surface-fixture.mjs", "--plugin-root", "../outside", "--check"],
    {
      cwd: process.cwd(),
      encoding: "utf8",
      timeout: 60_000,
      killSignal: "SIGKILL",
    },
  );

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /--plugin-root must be inside \.crabpot/);
});

function writeHangCommand(dir) {
  if (process.platform === "win32") {
    const file = path.join(dir, "hang-inspector.cmd");
    writeFileSync(file, `@echo off\r\n"${process.execPath}" -e "setTimeout(() => {}, 30000)"\r\n`);
    return file;
  }

  const file = path.join(dir, "hang-inspector");
  writeFileSync(file, `#!/bin/sh\nexec "${process.execPath}" -e 'setTimeout(() => {}, 30000)'\n`);
  chmodSync(file, 0o755);
  return file;
}
