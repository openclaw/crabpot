import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  finishLockedNpmInstall,
  lockedNpmDirectory,
  lockedNpmPackagePath,
  lockedNpmSteps,
  prepareLockedNpmInstall,
} from "../scripts/locked-npm-fixture.mjs";

const fixture = { name: "@example/plugin", version: "1.2.3" };

test("locked npm planning changes install, audit, and both probes only", () => {
  const steps = [
    { kind: "prepare", command: "copy" },
    { kind: "link-openclaw", command: "node link.js file:../openclaw" },
    { kind: "install", command: "npm install --ignore-scripts --legacy-peer-deps" },
    { kind: "audit", command: "npm audit --json > audit.json || true" },
    { kind: "capture", command: "node capture.js ./dist/index.js" },
    { kind: "synthetic-probe", command: "node probe.js --entrypoint ./dist/index.js" },
  ];
  const plan = lockedNpmSteps(steps, fixture);
  assert.deepEqual(plan.slice(0, 2), steps.slice(0, 2));
  assert.equal(plan[2].command, "npm ci --prefix .crabpot-npm --ignore-scripts --legacy-peer-deps --no-audit --no-fund");
  assert.equal(plan[3].command, "npm audit --prefix .crabpot-npm --package-lock-only --omit=dev --json > audit.json || true");
  assert.equal(plan[4].command, steps[4].command + " --cwd .crabpot-npm/node_modules/@example/plugin --plugin-root .");
  assert.equal(plan[5].command, steps[5].command + " --cwd .crabpot-npm/node_modules/@example/plugin --plugin-root .");
  assert.throws(() => lockedNpmSteps([...steps, { kind: "build" }], fixture), /compiled published entrypoint/);
});

test("locked npm copies exact shim inputs and links the selected host", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "crabpot-locked-npm-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = path.join(root, "workspace");
  const shim = path.join(root, "shim");
  const host = path.join(root, "openclaw");
  for (const directory of [workspace, shim, host]) await mkdir(directory);

  const shimManifest = JSON.stringify({ dependencies: { [fixture.name]: fixture.version } });
  const shimLock = JSON.stringify({ packages: { [`node_modules/${fixture.name}`]: { version: fixture.version } } });
  await writeFile(path.join(shim, "package.json"), shimManifest);
  await writeFile(path.join(shim, "package-lock.json"), shimLock);
  await writeFile(path.join(workspace, "package.json"), JSON.stringify({ ...fixture, version: "1.2.4" }));
  await assert.rejects(prepareLockedNpmInstall(workspace, shim, fixture), /same exact npm package/);
  await writeFile(path.join(workspace, "package.json"), JSON.stringify(fixture));
  await prepareLockedNpmInstall(workspace, shim, fixture);
  const installRoot = path.join(workspace, lockedNpmDirectory);
  assert.equal(await readFile(path.join(installRoot, "package.json"), "utf8"), shimManifest);
  assert.equal(await readFile(path.join(installRoot, "package-lock.json"), "utf8"), shimLock);
  await assert.rejects(prepareLockedNpmInstall(workspace, shim, fixture), { code: "EEXIST" });

  const installed = path.join(workspace, lockedNpmPackagePath(fixture.name));
  await mkdir(installed, { recursive: true });
  await writeFile(path.join(installed, "package.json"), JSON.stringify(fixture));
  await writeFile(path.join(host, "package.json"), JSON.stringify({ name: "openclaw" }));
  await finishLockedNpmInstall(workspace, fixture, "file:../openclaw");
  assert.equal(await realpath(path.join(installRoot, "node_modules", "openclaw")), await realpath(host));
});
