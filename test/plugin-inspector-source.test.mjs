import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  isPinnedCheckoutReady,
  pluginInspectorPackage,
  pluginInspectorRef,
  resolvePluginInspectorCliInvocation,
  resolvePluginInspectorCliPath,
} from "../scripts/plugin-inspector-source.mjs";

test("plugin inspector source pin requires an exact prepared checkout", (t) => {
  assert.equal(pluginInspectorRef, "31d9b6b984f99f6a739b43cc4706c4c5593be9f0");

  const checkoutDir = mkdtempSync(path.join(os.tmpdir(), "crabpot plugin inspector checkout "));
  t.after(() => rmSync(checkoutDir, { force: true, recursive: true }));
  const sourcePath = path.join(checkoutDir, "src", "index.js");
  const installMarker = path.join(checkoutDir, "node_modules", ".crabpot-install-ready");
  mkdirSync(path.dirname(sourcePath), { recursive: true });
  writeFileSync(sourcePath, "export {};\n", "utf8");
  runGit(checkoutDir, ["init"]);
  runGit(checkoutDir, ["add", "src/index.js"]);
  runGit(checkoutDir, [
    "-c",
    "user.name=Crabpot Test",
    "-c",
    "user.email=crabpot@example.invalid",
    "-c",
    "commit.gpgSign=false",
    "commit",
    "-m",
    "test fixture",
  ]);
  const fixtureRef = runGit(checkoutDir, ["rev-parse", "HEAD"]).stdout.trim();

  assert.equal(isPinnedCheckoutReady(checkoutDir, fixtureRef), false);
  mkdirSync(path.dirname(installMarker), { recursive: true });
  writeFileSync(installMarker, `${fixtureRef}\n`, "utf8");
  assert.equal(isPinnedCheckoutReady(checkoutDir, fixtureRef), true);
  assert.equal(isPinnedCheckoutReady(checkoutDir, pluginInspectorRef), false);
  rmSync(installMarker);
  assert.equal(isPinnedCheckoutReady(checkoutDir, fixtureRef), false);
});

test("checked-in workspace plans use the pinned Inspector helper", () => {
  for (const format of ["json", "md"]) {
    const file = `reports/crabpot-workspace-plan.${format}`;
    const root = new URL("../", import.meta.url);
    const report = new URL(file, root);
    // The publishing job clears working copies before tests. Container jobs keep both files.
    const plan = existsSync(report)
      ? readFileSync(report, "utf8")
      : execFileSync("git", ["cat-file", "blob", `:${file}`], {
          cwd: root,
          encoding: "utf8",
          maxBuffer: 4 * 1024 * 1024,
        });
    const commands = plan.matchAll(
      /plugin-inspector\/([^/\s]+)\/src\/(?:link-openclaw-workspace|prune-workspace-dev-deps)-cli\.js/g,
    );
    const refs = new Set(Array.from(commands, ([, ref]) => ref));
    assert.deepEqual(refs, new Set([pluginInspectorRef]), `Regenerate the ${format} workspace plan`);
  }
});

test("plugin inspector smoke defaults to the published npm package", () => {
  withEnv({}, () => {
    const invocation = resolvePluginInspectorCliInvocation();

    assert.equal(invocation.command, "npm");
    assert.equal(pluginInspectorPackage, "@openclaw/plugin-inspector@0.5.0");
    assert.deepEqual(invocation.args, ["exec", "--yes", "--package", pluginInspectorPackage, "--", "plugin-inspector"]);
    assert.equal(invocation.shell, process.platform === "win32");
  });
});

test("plugin inspector smoke can run local source or an explicit binary", () => {
  withEnv({ CRABPOT_PLUGIN_INSPECTOR_CLI: "source" }, () => {
    assert.deepEqual(resolvePluginInspectorCliInvocation(), {
      command: process.execPath,
      args: [resolvePluginInspectorCliPath()],
    });
  });

  withEnv({}, () => {
    assert.deepEqual(resolvePluginInspectorCliInvocation({ preferSource: true }), {
      command: process.execPath,
      args: [resolvePluginInspectorCliPath()],
    });
  });

  withEnv({ CRABPOT_PLUGIN_INSPECTOR_BIN: "/tmp/plugin-inspector" }, () => {
    assert.deepEqual(resolvePluginInspectorCliInvocation(), {
      command: "/tmp/plugin-inspector",
      args: [],
    });
  });
});

test("plugin inspector smoke check fails on a real missing registration", (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "crabpot-inspector-smoke-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  mkdirSync(path.join(root, "fixture"));
  writeFileSync(path.join(root, "fixture", "index.js"), "export {};\n");
  const configPath = path.join(root, "config.json");
  writeFileSync(configPath, JSON.stringify({
    version: 1,
    submoduleRoot: ".",
    fixtures: [{
      id: "fixture", path: "fixture", repo: "https://example.invalid/fixture.git",
      priority: "high", seams: ["tool"], expect: { registrations: ["registerTool"] },
    }],
  }));
  const env = {
    ...process.env,
    CRABPOT_PLUGIN_INSPECTOR_DIR: path.dirname(path.dirname(resolvePluginInspectorCliPath())),
    CRABPOT_PLUGIN_INSPECTOR_CLI: "source",
  };
  delete env.CRABPOT_PLUGIN_INSPECTOR_BIN;
  for (const check of [false, true]) {
    const out = path.join(root, check ? "checked" : "report-only");
    const result = spawnSync(process.execPath, [
      "scripts/run-plugin-inspector-smoke.mjs", "--config", configPath, "--out", out,
      ...(check ? ["--check"] : []),
    ], { cwd: new URL("..", import.meta.url), env, encoding: "utf8", timeout: 60_000, killSignal: "SIGKILL" });
    assert.ifError(result.error);
    assert.match(result.stdout, /Status: FAIL/, result.stderr);
    const report = JSON.parse(readFileSync(path.join(out, "plugin-inspector-report.json"), "utf8"));
    assert.equal(report.status, "fail");
    assert.equal(report.breakages[0].code, "missing-expected-seam");
    assert.equal(result.status, check ? 1 : 0, result.stderr || result.stdout);
  }
});

test("resource smoke exercises the selected package's public collector export", () => {
  const result = spawnSync(process.execPath, [
    "test/fixtures/resource-profile-smoke.mjs", path.dirname(path.dirname(resolvePluginInspectorCliPath())),
  ], { cwd: new URL("..", import.meta.url), env: {}, encoding: "utf8", timeout: 20_000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.coverage, "collector-contract-only");
  assert.equal(report.samples.before.pid, result.pid);
  assert.equal(report.deltas.allocation.activeResourceDelta.Timeout, 1);
  assert.equal(report.deltas.disposal.activeResourceDelta.Timeout, -1);
});

test("resource smoke fails when the selected package does not export the collector", (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "crabpot-resource-export-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  writeFileSync(path.join(root, "package.json"), JSON.stringify({
    name: "@openclaw/plugin-inspector", exports: { ".": "./index.js" },
  }));
  const result = spawnSync(process.execPath, ["test/fixtures/resource-profile-smoke.mjs", root], {
    cwd: new URL("..", import.meta.url), env: {}, encoding: "utf8", timeout: 20_000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ERR_PACKAGE_PATH_NOT_EXPORTED/);
});

test("plugin inspector checkout head probe returns instead of blocking when git hangs", {
  skip: process.platform === "win32",
}, (t) => {
  const hangDir = mkdtempSync(path.join(os.tmpdir(), "crabpot-git-head-hang-"));
  const checkoutDir = mkdtempSync(path.join(os.tmpdir(), "crabpot-git-head-checkout-"));
  t.after(() => {
    rmSync(hangDir, { force: true, recursive: true });
    rmSync(checkoutDir, { force: true, recursive: true });
  });
  // Windows Git remains a native executable, covered by the real checkout above.
  const hangGit = path.join(hangDir, "git");
  writeFileSync(hangGit, `#!/bin/sh\nexec "${process.execPath}" -e 'setTimeout(() => {}, 30000)'\n`);
  chmodSync(hangGit, 0o755);
  mkdirSync(path.join(checkoutDir, "src"), { recursive: true });
  writeFileSync(path.join(checkoutDir, "src", "index.js"), "export {};\n", "utf8");
  mkdirSync(path.join(checkoutDir, "node_modules"), { recursive: true });
  writeFileSync(path.join(checkoutDir, "node_modules", ".crabpot-install-ready"), "ready\n", "utf8");

  withEnv({ CRABPOT_GIT_TIMEOUT_MS: "250" }, () => {
    const startedAt = Date.now();
    const previousPath = process.env.PATH;
    process.env.PATH = `${hangDir}${path.delimiter}${previousPath}`;
    try {
      assert.throws(() => isPinnedCheckoutReady(checkoutDir, "unused"), (error) => {
        assert.match(error.message, /timed out after 250ms/);
        assert.equal(error.code, undefined);
        assert.equal(error.cause.code, "ETIMEDOUT");
        assert.ok(error.cause.startupTrace.some(({ phase }) => phase === "worker-entered"));
        return true;
      });
      assert.ok(Date.now() - startedAt < 4_000, "hung git rev-parse must return");
    } finally {
      process.env.PATH = previousPath;
    }
  });
});

function runGit(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8", timeout: 60_000, killSignal: "SIGKILL" });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

function withEnv(values, callback) {
  const keys = [
    "CRABPOT_PLUGIN_INSPECTOR_BIN",
    "CRABPOT_PLUGIN_INSPECTOR_CLI",
    "CRABPOT_GIT_TIMEOUT_MS",
    "CRABPOT_NPM_TIMEOUT_MS",
    "CRABPOT_PLUGIN_INSPECTOR_TIMEOUT_MS",
  ];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) {
    delete process.env[key];
  }
  Object.assign(process.env, values);
  try {
    callback();
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous[key];
      }
    }
  }
}
