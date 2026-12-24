import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { inspectionSnapshotEnv, readInspectionSnapshot, writeInspectionSnapshot } from "../scripts/inspection-snapshot.mjs";
import { mergeRuntimeProfiles } from "../scripts/profile-contract-runtime.mjs";

test("inspection snapshot round-trips only for the selection it captured", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "crabpot-snapshot-"));
  try {
    const snapshotPath = path.join(dir, "inspection.json");
    const env = { [inspectionSnapshotEnv]: snapshotPath };
    const input = { inspected: { fixtures: [{ id: "a" }] }, openclawPath: "./openclaw" };
    assert.equal(readInspectionSnapshot({}, {}), null);
    writeInspectionSnapshot(snapshotPath, input, { openclawPath: "./openclaw" });
    assert.deepEqual(readInspectionSnapshot({ openclawPath: "./openclaw" }, env), input);
    // A producer for another target must never reuse it.
    assert.throws(() => readInspectionSnapshot({ openclawPath: false }, env), /was captured for/);
    writeFileSync(snapshotPath, "{");
    assert.throws(() => readInspectionSnapshot({ openclawPath: "./openclaw" }, env), /unreadable/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("merged runtime profile keeps per-command sample counts and summarizes all commands", async () => {
  const command = (id, category, walls) => ({
    id,
    category,
    samples: walls.map((wallMs) => ({ wallMs, peakRssMb: wallMs / 10, cpuMsEstimate: wallMs })),
    wallMs: { median: walls[Math.floor(walls.length / 2)], max: Math.max(...walls) },
    peakRssMb: { max: Math.max(...walls) / 10 },
    rssDeltaMb: { max: 1 },
    cpuMsEstimate: { max: Math.max(...walls) },
    harnessHeapDeltaMb: { max: 0 },
    rssSampleCount: walls.length,
    cpuSampleCount: walls.length,
  });
  const profiles = [
    { generatedAt: "deterministic", platform: { os: "x" }, commands: [command("boot", "baseline", [1, 2, 3])] },
    { generatedAt: "deterministic", platform: { os: "x" }, commands: [command("inspect", "scan", [100])] },
  ];
  const merged = await mergeRuntimeProfiles(profiles, {
    runs: 3,
    report: { fixtures: [] },
    inspection: { inspections: [] },
    buildRuntimeProfile: async () => ({ schemaVersion: 1, targetOpenClaw: { status: "ok" }, fixtureInventory: { fixtures: 0 } }),
  });
  assert.equal(merged.runs, 3);
  assert.deepEqual(merged.commands.map((entry) => entry.samples.length), [3, 1]);
  assert.equal(merged.summary.commandCount, 2);
  assert.equal(merged.summary.sampleCount, 4);
  assert.equal(merged.summary.p95WallMs, 100);
  assert.equal(merged.summary.maxPeakRssMb, 10);
  assert.deepEqual(merged.groups.map((group) => group.category), ["baseline", "scan"]);
  assert.deepEqual(merged.targetOpenClaw, { status: "ok" });
});
